import { type MapBounds, covers, isClearlySmaller } from "@ogw_front/utils/visible_map_area";
import { type ViewKey, coveredBy, neededGround, viewKey, visibleGround } from "./ground_view.js";
import type { ComputedRef } from "vue";
import type { TopographyLayer } from "./types.js";
import type { TopographyLayers } from "./layer.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTimeoutFn } from "@vueuse/core";
import { useViewersStore } from "@ogw_front/stores/viewers";

// The heights take seconds to come: longer than for the maps
const REST_DELAY_MILLISECONDS = 1000;

interface NextView {
  area: MapBounds | undefined;
  view: ViewKey | undefined;
}

type CurrentViewer = () => ViewerId | undefined;

type FollowedLayers = Pick<TopographyLayers, "follow" | "isBusy" | "isReady" | "layer">;

interface ViewFollower {
  // The camera of the viewer started, went on or ended a move: the surface follows it once it rests
  cameraChanged: (viewerId: ViewerId) => void;
  // The layer was updated for another reason than the view, which it may not suit
  resume: () => void;
  // The same after a failure, or in another project
  restart: () => void;
}

// Whether the providers have no finer heights: the new surface was asked to be finer, and is not
function isFinest(former: TopographyLayer, now: TopographyLayer): boolean {
  return (
    isClearlySmaller(coveredBy(now), coveredBy(former)) &&
    now.surface.spacing >= former.surface.spacing
  );
}

// The viewer whose camera moved last, else the first one
function useFollowedViewer(): { moved: (viewerId: ViewerId) => void; current: CurrentViewer } {
  const viewersStore = useViewersStore();
  let movedViewer: ViewerId | undefined = undefined;
  return {
    moved: (viewerId) => {
      movedViewer = viewerId;
    },
    current: () => {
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
  { layer, isReady, isBusy, follow }: FollowedLayers,
  shown: ComputedRef<boolean>,
): ViewFollower {
  const viewer = useFollowedViewer();
  let askedView: ViewKey | undefined = undefined;
  let askedFrom: TopographyLayer | undefined = undefined;
  let hasFailed = false;
  // Until the camera has rested long enough
  let isMoving = false;
  // The spacing of the finest heights the providers gave, once known
  let finest = 0;

  // The view to ask a surface for, if it needs one
  function nextView(former: TopographyLayer): NextView | undefined {
    const viewerId = viewer.current();
    if (viewerId === undefined || useHybridViewerStore(viewerId).is_moving) {
      return undefined;
    }
    const visible = visibleGround(viewerId, former);
    const needed = visible && neededGround(former, visible);
    if (needed === undefined) {
      return undefined;
    }
    const view = viewKey(viewerId);
    // The heights of a new surface tell better what the same view shows: only a finer one is then asked, so this ends
    const isAlreadyAsked = view === askedView && (!needed.isOnlyFiner || former === askedFrom);
    const isFinestShown = needed.isOnlyFiner && former.surface.spacing <= finest;
    if (isAlreadyAsked || isFinestShown) {
      return undefined;
    }
    return { area: needed.area, view };
  }

  async function followView(): Promise<void> {
    const former = layer.value;
    const canFollow = shown.value && !hasFailed && !isMoving;
    // The end of what is running, or of the move, calls it again
    if (former === undefined || !canFollow || !isReady() || isBusy()) {
      return;
    }
    const next = nextView(former);
    if (next === undefined) {
      return;
    }
    askedView = next.view;
    askedFrom = former;
    await follow(next.area, {
      isUseful: () => stillCovers(viewer.current(), former, next.area),
      onFailure: () => {
        hasFailed = true;
      },
    });
    if (layer.value !== undefined && isFinest(former, layer.value)) {
      finest = layer.value.surface.spacing;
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

  function resume(): void {
    askedView = undefined;
    finest = 0;
    void followView();
  }

  return {
    cameraChanged: (viewerId) => {
      viewer.moved(viewerId);
      isMoving = true;
      rest.start();
    },
    resume,
    restart: () => {
      hasFailed = false;
      resume();
    },
  };
}

export type { ViewFollower };
export { useViewFollower };
