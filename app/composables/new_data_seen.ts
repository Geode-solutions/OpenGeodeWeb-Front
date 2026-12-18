import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { Milliseconds } from "@ogw_front/types/time";
import { useTimeoutFn } from "@vueuse/core";
import { useViewersStore } from "@ogw_front/stores/viewers";

// The mouse crossing the tree does not count as seeing its rows
const SEEN_DELAY: Milliseconds = 100;

// A new data is seen once its row is hovered for a while, or clicked. The row of a data has the id of the data
function useNewDataSeen(): {
  onRowEnter: (id: DataId) => void;
  onRowLeave: () => void;
  onRowClick: (id: DataId) => void;
} {
  const viewersStore = useViewersStore();
  const hoveredId = ref<DataId | undefined>(undefined);
  const { start, stop } = useTimeoutFn(
    (id: DataId) => {
      viewersStore.markAsSeen(id);
    },
    SEEN_DELAY,
    { immediate: false },
  );

  // A data still loading becomes new under the mouse: its delay starts then
  const hoveredNewId = computed(() => {
    const id = hoveredId.value;
    return id !== undefined && viewersStore.newDataIds.has(id) ? id : undefined;
  });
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

  function onRowEnter(id: DataId): void {
    hoveredId.value = id;
  }

  function onRowLeave(): void {
    hoveredId.value = undefined;
  }

  function onRowClick(id: DataId): void {
    viewersStore.markAsSeen(id);
  }

  return { onRowEnter, onRowLeave, onRowClick };
}

export { useNewDataSeen };
