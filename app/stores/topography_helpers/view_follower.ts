import { type MapBounds, covers } from "@ogw_front/utils/visible_map_area";
import { type ViewKey, neededGround, shownKey, visibleGround } from "./ground_view.js";
import { closerProviders, isBetter } from "./closer_surface.js";
import type { ComputedRef } from "vue";
import type { Count } from "@ogw_front/types/ui";
import type { TopographyLayer } from "./types.js";
import type { TopographyLayers } from "./layer.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useFailedSources } from "./failed_sources.js";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTimeoutFn } from "@vueuse/core";
import { useViewersStore } from "@ogw_front/stores/viewers";

// The heights take seconds to come: longer than for the maps
const REST_DELAY_MILLISECONDS = 1000;
// The view is found with the heights of the surface shown. Those of the next one may show that it was wrong: the same
// View is then asked again, but never without end
const MAX_REQUESTS_PER_VIEW = 3;

// The last view asked, and how many times
interface AskedView {
  view: ViewKey;
  // The surface it was not right for: not asked again from the same one, unless the answer was dropped
  from: TopographyLayer | undefined;
  requests: Count;
}

interface NextView extends AskedView {
  area: MapBounds | undefined;
  // The layer covers the view
  isInside: boolean;
}

type CurrentViewer = () => ViewerId | undefined;

type FollowedLayers = Pick<TopographyLayers, "canFollow" | "follow" | "isReady" | "layer">;

interface ViewFollower {
  // The camera of the viewer started, went on or ended a move: the surface follows it once it rests
  cameraChanged: (viewerId: ViewerId) => void;
  // The viewer has another size: the one followed stays the last one moved
  sizeChanged: (viewerId: ViewerId) => void;
  // The layer may have changed: the view is asked if it needs it, within its requests
  follow: () => void;
  // The layer was updated for another reason than the view, which it may not suit
  resume: () => void;
  // The same after a failure, or in another project
  restart: () => void;
}

// The viewer whose camera moved last, else the first one
function useFollowedViewer(): { moved: (viewerId: ViewerId) => void; current: CurrentViewer } {
  const viewersStore = useViewersStore();
  let movedViewer: ViewerId | undefined = undefined;
  return {
    moved: (viewerId): void => {
      movedViewer = viewerId;
    },
    current: (): ViewerId | undefined => {
      const { viewerIdList } = viewersStore;
      return viewerIdList.find((viewerId) => viewerId === movedViewer) ?? viewerIdList[0];
    },
  };
}

// The camera may have moved since the area was asked
function stillCovers(
  viewerId: ViewerId | undefined,
  layer: TopographyLayer,
  area: MapBounds | undefined,
): boolean {
  if (viewerId === undefined) {
    return true;
  }
  const visible = visibleGround(viewerId, layer);
  return visible === undefined || covers(area ?? layer.project.bounds, visible);
}

// Brings the surface of what the last viewer moved shows, one at a time
function useViewFollower(
  { layer, isReady, canFollow, follow }: FollowedLayers,
  shown: ComputedRef<boolean>,
): ViewFollower {
  const viewer = useFollowedViewer();
  const failedSources = useFailedSources(layer);
  let asked: AskedView | undefined = undefined;
  let hasFailed = false;
  // Until the camera has rested long enough
  let isMoving = false;

  function lastAsked(): AskedView | undefined {
    return asked;
  }

  function requestsOf(view: ViewKey): Count {
    const last = lastAsked();
    return last?.view === view ? last.requests : 0;
  }

  // The view to ask a surface for, if it needs one
  function nextView(former: TopographyLayer): NextView | undefined {
    const viewerId = viewer.current();
    if (viewerId === undefined || useHybridViewerStore(viewerId).is_moving) {
      return undefined;
    }
    const view = shownKey(viewerId);
    const visible = visibleGround(viewerId, former);
    if (view === undefined || visible === undefined) {
      return undefined;
    }
    let needed = neededGround(former, visible);
    if (failedSources.mayAskAgain()) {
      needed ??= { area: former.area, isOnlyFiner: true };
    }
    if (needed === undefined) {
      return undefined;
    }
    const requests = requestsOf(view);
    const isAlreadyAsked = requests > 0 && former === asked?.from;
    if (isAlreadyAsked || requests >= MAX_REQUESTS_PER_VIEW) {
      return undefined;
    }
    const { area, isOnlyFiner: isInside } = needed;
    return { area, isInside, view, from: former, requests: requests + 1 };
  }

  async function followView(): Promise<void> {
    const former = layer.value;
    const isFollowing = shown.value && !hasFailed && !isMoving;
    if (former === undefined || !isFollowing || !isReady()) {
      return;
    }
    const next = nextView(former);
    // The end of what is running, or of the move, calls it again
    if (next === undefined || !canFollow(next.area)) {
      return;
    }
    asked = next;
    const { area, isInside } = next;
    // Nothing better comes for this view: not asked again until it changes
    let isOver = false;
    const isSameArea = area === former.area;
    function isOfLayer(): boolean {
      return isSameArea && layer.value === former;
    }
    await follow(area, {
      isInside,
      onAnswer: ({ failed_sources }) => {
        if (isOfLayer()) {
          failedSources.answered(failed_sources);
        }
      },
      choose: (listed) => {
        let providers = listed;
        if (isInside) {
          providers = closerProviders(former.surface, listed);
        }
        isOver = providers.length === 0;
        return providers;
      },
      isUseful: (surface) => {
        if (!stillCovers(viewer.current(), former, area)) {
          return false;
        }
        isOver = isInside && !isBetter(surface, former.surface, isSameArea);
        return !isOver;
      },
      onFailure: (isSilent) => {
        isOver = true;
        hasFailed = !isSilent;
        if (isOfLayer()) {
          failedSources.unanswered();
        }
      },
    });
    if (asked === next && layer.value === former && !isOver) {
      // Dropped, as the camera had left the view: it may come back to it
      asked = { ...next, from: undefined };
    }
    // The view may have changed meanwhile
    await followView();
  }

  const rest = useTimeoutFn(
    () => {
      isMoving = false;
      void followView();
    },
    REST_DELAY_MILLISECONDS,
    { immediate: false },
  );

  function waitForRest(): void {
    isMoving = true;
    rest.start();
  }

  function resume(): void {
    asked = undefined;
    void followView();
  }

  return {
    cameraChanged: (viewerId): void => {
      viewer.moved(viewerId);
      waitForRest();
    },
    sizeChanged: (viewerId): void => {
      if (viewerId === viewer.current()) {
        waitForRest();
      }
    },
    follow: (): void => {
      void followView();
    },
    resume,
    restart: (): void => {
      hasFailed = false;
      failedSources.allow();
      resume();
    },
  };
}

export type { ViewFollower };
export { useViewFollower };
