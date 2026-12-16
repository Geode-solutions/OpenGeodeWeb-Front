// Local imports
import { type LifecycleQueue, useLifecycleQueue } from "./lifecycle_queue";
import { type ViewersBulk, useViewersBulk } from "./viewers_bulk";
import { type ViewersState, useViewerLifecycle } from "./viewer_lifecycle";
// Third party imports
import type { PendingImport } from "./import_state";
import type { Ref } from "vue";
import type { ViewerId } from "./types";

// The actions of the viewers store that change the list of viewers (or take a data out of them) run one after the
// Other: each checks and changes the state across several awaits. Data are added together
interface ViewersActions extends Pick<
  ViewersBulk,
  "addData" | "clear" | "closeEveryViewer" | "importStores" | "removeData" | "resetViewers"
> {
  createViewer: ReturnType<typeof useViewerLifecycle>["createViewer"];
  closeViewer: ReturnType<typeof useViewerLifecycle>["closeViewer"];
  // The same actions, for what runs inside a queued task: waiting for the queue from there would never end
  unqueued: ReturnType<typeof useViewerLifecycle>;
  runExclusive: LifecycleQueue["enqueue"];
}

function useViewersActions(
  state: ViewersState,
  pendingImports: Ref<PendingImport[]>,
): ViewersActions {
  const queue = useLifecycleQueue();
  const unqueued = useViewerLifecycle(state);
  const bulk = useViewersBulk(state, pendingImports, async (): Promise<ViewerId> => {
    const viewerId = await unqueued.newViewer();
    return viewerId;
  });
  return {
    addData: queue.queuedTogether(bulk.addData),
    clear: bulk.clear,
    closeEveryViewer: queue.queued(bulk.closeEveryViewer),
    importStores: queue.queued(bulk.importStores),
    removeData: queue.queued(bulk.removeData),
    resetViewers: queue.queued(bulk.resetViewers),
    createViewer: queue.queued(unqueued.createViewer),
    closeViewer: queue.queued(unqueued.closeViewer),
    unqueued,
    runExclusive: queue.enqueue,
  };
}

export type { ViewersActions };
export { useViewersActions };
