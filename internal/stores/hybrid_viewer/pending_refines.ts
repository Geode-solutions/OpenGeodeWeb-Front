import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { runInViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";

// The refines not ended yet: each one fetches the simplified light viewable of a data, then rebuilds its scene actor
// In place of the bounding box. The viewer shows the count (data-pending-refines), so that the tests wait for the
// Detail before moving the camera or taking a screenshot
interface PendingRefines {
  pendingRefines: ComputedRef<number>;
  trackRefine: <Result>(work: () => Promise<Result>) => Promise<Result>;
}

function createPendingRefines(): PendingRefines {
  const count = ref(0);

  // Counts from the call, before the work starts, until it ends, failed or not
  async function trackRefine<Result>(work: () => Promise<Result>): Promise<Result> {
    count.value += 1;
    try {
      const result = await work();
      return result;
    } finally {
      count.value -= 1;
    }
  }

  // A getter, not a state: the hybridViewer store spreads this slice, and Pinia would make a ref writable state
  const pendingRefines = computed(() => count.value);

  return { pendingRefines, trackRefine };
}

// One count per viewer, see runInViewerScope
function usePendingRefines(viewerId: ViewerId): PendingRefines {
  return runInViewerScope(viewerId, "pendingRefines", createPendingRefines);
}

export { usePendingRefines };
export type { PendingRefines };
