import type { Milliseconds } from "@ogw_front/types/time";
import type { TreeNodeId } from "@ogw_front/types/identifiers";
import { useTimeoutFn } from "@vueuse/core";
import { useViewersStore } from "@ogw_front/stores/viewers";

// The mouse crossing the tree does not count as seeing its rows
const SEEN_DELAY: Milliseconds = 100;

// A new data is seen once its row is hovered for a while, or clicked
function useNewDataSeen(): {
  onRowEnter: (id: TreeNodeId) => void;
  onRowLeave: () => void;
  onRowClick: (id: TreeNodeId) => void;
} {
  const viewersStore = useViewersStore();
  const hoveredId = ref<TreeNodeId | undefined>(undefined);
  const { start, stop } = useTimeoutFn(
    (id: TreeNodeId) => {
      viewersStore.markAsSeen(id);
    },
    SEEN_DELAY,
    { immediate: false },
  );

  // A data still loading becomes new under the mouse: its delay starts then
  const hoveredNewId = computed(() =>
    viewersStore.newDataIds.find((newId) => newId === hoveredId.value),
  );
  watch(
    hoveredNewId,
    (id) => {
      if (id === undefined) {
        stop();
      } else {
        start(id);
      }
    },
    { flush: "sync" },
  );

  function onRowEnter(id: TreeNodeId): void {
    hoveredId.value = id;
  }

  function onRowLeave(): void {
    hoveredId.value = undefined;
  }

  function onRowClick(id: TreeNodeId): void {
    viewersStore.markAsSeen(id);
  }

  return { onRowEnter, onRowLeave, onRowClick };
}

export { useNewDataSeen };
