import type { ComputedRef, Ref } from "vue";
import type { TopographyKey, TopographyRequest } from "./types.js";
import type { BasemapBuildNumber } from "@ogw_front/stores/basemap_helpers/build_numbers";

// A request not answered yet. Only its starter handles the answer, for the last update that wants it
interface RunningRequest {
  key: TopographyKey;
  asked: TopographyRequest;
  wantedBy: BasemapBuildNumber;
  // Until its surface is drawn
  downloading: boolean;
  done: Promise<void>;
}

type RequestHandler = (request: RunningRequest) => Promise<void>;

interface RunningRequests {
  // The last request asked is downloading
  downloading: ComputedRef<boolean>;
  // Sent by the handler, unless the same one is still running: it then answers for this one too
  ask: (
    asked: TopographyRequest,
    wantedBy: BasemapBuildNumber,
    handle: RequestHandler,
  ) => Promise<void>;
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

  async function ask(
    asked: TopographyRequest,
    wantedBy: BasemapBuildNumber,
    handle: RequestHandler,
  ): Promise<void> {
    const key = keyOf(asked);
    current.value = key;
    const same = running.get(key);
    if (same !== undefined) {
      same.wantedBy = wantedBy;
      await same.done;
      return;
    }
    const request = reactive<RunningRequest>({
      key,
      asked,
      wantedBy,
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
    release,
    leaveCurrent,
    clear: () => {
      running.clear();
    },
  };
}

export type { RunningRequest };
export { keyOf, useRunningRequests };
