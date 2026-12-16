import type { Milliseconds } from "@ogw_front/types/time";
import type { TreeNodeId } from "@ogw_front/types/identifiers";
import { useTimeoutFn } from "@vueuse/core";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

// The mouse crossing the tree does not count as seeing its rows
const SEEN_DELAY: Milliseconds = 300;

// A new data is seen once its row is hovered for a while, or clicked
function useNewDataSeen(): {
  onRowEnter: (id: TreeNodeId) => void;
  onRowLeave: () => void;
  onRowClick: (id: TreeNodeId) => void;
} {
  const treeviewStore = useTreeviewStore();
  const { start, stop } = useTimeoutFn(
    (id: TreeNodeId) => {
      treeviewStore.markAsSeen(id);
    },
    SEEN_DELAY,
    { immediate: false },
  );

  function onRowEnter(id: TreeNodeId): void {
    start(id);
  }

  function onRowLeave(): void {
    stop();
  }

  function onRowClick(id: TreeNodeId): void {
    treeviewStore.markAsSeen(id);
  }

  return { onRowEnter, onRowLeave, onRowClick };
}

export { useNewDataSeen };
