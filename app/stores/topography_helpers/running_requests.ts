import type { ComputedRef, Ref } from "vue";
import type { TopographyKey, TopographyProvider, TopographyRequest } from "./types.js";
import type { BasemapBuildNumber } from "@ogw_front/stores/basemap_helpers/build_numbers";
import type { BasemapTopographyResponse } from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import type { MapBounds } from "@ogw_front/utils/visible_map_area";

// A request that follows the view, and not a click: what is shown stays in any case
interface LiveUpdate {
  // Among the ones of the area, in the order to ask them. Without any, nothing is downloaded
  choose: (listed: readonly TopographyProvider[]) => readonly TopographyProvider[];
  // A surface came, even one that is not useful
  onAnswer: (surface: BasemapTopographyResponse) => void;
  // Asked when the surface comes: the view, or the layer, may have changed since
  isUseful: (surface: BasemapTopographyResponse) => boolean;
  // The surface shown covers the view: the new one is not needed
  isInside: boolean;
  // A silent one is not told to the user, and the next views are followed
  onFailure: (isSilent: boolean) => void;
}

interface SurfaceToAsk {
  asked: TopographyRequest;
  // The whole area of the project at that time
  whole: TopographyRequest;
  // The part of the project area asked, none for the whole of it
  area: MapBounds | undefined;
  live: LiveUpdate | undefined;
  wantedBy: BasemapBuildNumber;
}

// A request not answered yet. Only its starter handles the answer, for the last update that wants it
interface RunningRequest extends SurfaceToAsk {
  key: TopographyKey;
  // Until its surface is drawn
  downloading: boolean;
  done: Promise<void>;
}

type RequestHandler = (request: RunningRequest) => Promise<void>;

interface RunningRequests {
  // The last request asked is downloading
  downloading: ComputedRef<boolean>;
  // Sent by the handler, unless the same one is still running: it then answers for this one too
  ask: (toAsk: SurfaceToAsk, handle: RequestHandler) => Promise<void>;
  isIdle: () => boolean;
  isRunning: (asked: TopographyRequest) => boolean;
  // From now on, the same request is asked again
  release: (request: RunningRequest) => void;
  // No request is the one to show any more
  leaveCurrent: () => void;
  clear: () => void;
}

// Two requests are the same when their keys are
function keyOf(asked: TopographyRequest): TopographyKey {
  return JSON.stringify(asked);
}

// The requests running at once: the same one is never sent twice
function useRunningRequests(): RunningRequests {
  const running = reactive(new Map<TopographyKey, RunningRequest>());
  const current: Ref<TopographyKey | undefined> = ref(undefined);
  const downloading = computed(
    () => current.value !== undefined && running.get(current.value)?.downloading === true,
  );

  function release(request: RunningRequest): void {
    if (running.get(request.key) === request) {
      running.delete(request.key);
    }
  }

  async function ask(toAsk: SurfaceToAsk, handle: RequestHandler): Promise<void> {
    const key = keyOf(toAsk.asked);
    current.value = key;
    const same = running.get(key);
    if (same !== undefined) {
      same.wantedBy = toAsk.wantedBy;
      same.live = toAsk.live;
      await same.done;
      return;
    }
    const request = reactive<RunningRequest>({
      ...toAsk,
      key,
      downloading: false,
      done: Promise.resolve(),
    });
    running.set(key, request);
    request.done = handle(request);
    await request.done;
  }

  function leaveCurrent(): void {
    current.value = undefined;
  }

  return {
    downloading,
    ask,
    isIdle: () => running.size === 0,
    isRunning: (asked) => running.has(keyOf(asked)),
    release,
    leaveCurrent,
    clear: (): void => {
      running.clear();
    },
  };
}

export type { LiveUpdate, RunningRequest, SurfaceToAsk };
export { keyOf, useRunningRequests };
