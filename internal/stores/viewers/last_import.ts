// Third party imports
import { type ComputedRef, type Ref, computed, nextTick, ref } from "vue";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import type { TreeNodeId } from "@ogw_front/types/identifiers";
import type { ViewerRecord } from "./types";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

interface LastImport {
  // The data of the last import the user has not seen yet
  newDataIds: Ref<DataId[]>;
  // The row the trees scroll to while an import runs
  rowToReveal: ComputedRef<TreeNodeId | undefined>;
  whileImporting: <Result>(work: () => Promise<Result>) => Promise<Result>;
  revealPendingImport: (geodeObjectType: GeodeObjectType, id: TreeNodeId) => void;
  forgetPendingImport: (id: TreeNodeId) => void;
  revealData: (geodeObjectType: GeodeObjectType, dataId: DataId) => void;
  markAsNew: (dataId: DataId) => void;
  markAsSeen: (dataId: DataId) => void;
  forgetLastImport: () => void;
}

// What the objects trees highlight of the last import, the same in every viewer: not saved
function useLastImport(viewers: Ref<readonly ViewerRecord[]>): LastImport {
  const newDataIds = ref<DataId[]>([]);
  const revealedGroups = ref<GeodeObjectType[]>([]);
  const revealedPendingImport = ref<TreeNodeId | undefined>(undefined);
  const revealedData = ref<DataId | undefined>(undefined);
  let runningImports = 0;

  // The first file of the import, then the first data once that file is converted, or has failed
  const rowToReveal = computed(() => revealedPendingImport.value ?? revealedData.value);

  function forgetRevealed(): void {
    revealedGroups.value = [];
    revealedPendingImport.value = undefined;
    revealedData.value = undefined;
  }

  function forgetLastImport(): void {
    newDataIds.value = [];
    forgetRevealed();
  }

  // An import started while another one runs joins it: their data are new together
  async function whileImporting<Result>(work: () => Promise<Result>): Promise<Result> {
    if (runningImports === 0) {
      forgetLastImport();
    }
    runningImports += 1;
    try {
      const result = await work();
      return result;
    } finally {
      // The trees see the last row before it is forgotten: a viewer opened later does not scroll to it
      await nextTick();
      runningImports -= 1;
      if (runningImports === 0) {
        forgetRevealed();
      }
    }
  }

  // The group of an imported type is unfolded once per import: folded again by the user meanwhile, it stays folded
  function unfoldGroup(geodeObjectType: GeodeObjectType): void {
    if (revealedGroups.value.includes(geodeObjectType)) {
      return;
    }
    revealedGroups.value.push(geodeObjectType);
    for (const viewer of viewers.value) {
      const treeviewStore = useTreeviewStore(viewer.id);
      const objectsView = treeviewStore.opened_views.find((view) => view.type === "object");
      if (objectsView && !objectsView.opened.includes(geodeObjectType)) {
        treeviewStore.setOpened(objectsView.id, [...objectsView.opened, geodeObjectType]);
      }
    }
  }

  function revealPendingImport(geodeObjectType: GeodeObjectType, id: TreeNodeId): void {
    if (rowToReveal.value === undefined) {
      revealedPendingImport.value = id;
    }
    unfoldGroup(geodeObjectType);
  }

  function forgetPendingImport(id: TreeNodeId): void {
    if (revealedPendingImport.value === id) {
      revealedPendingImport.value = undefined;
    }
  }

  function revealData(geodeObjectType: GeodeObjectType, dataId: DataId): void {
    revealedData.value ??= dataId;
    unfoldGroup(geodeObjectType);
  }

  function markAsNew(dataId: DataId): void {
    if (!newDataIds.value.includes(dataId)) {
      newDataIds.value = [...newDataIds.value, dataId];
    }
  }

  function markAsSeen(dataId: DataId): void {
    if (newDataIds.value.includes(dataId)) {
      newDataIds.value = newDataIds.value.filter((newId) => newId !== dataId);
    }
  }

  return {
    newDataIds,
    rowToReveal,
    whileImporting,
    revealPendingImport,
    forgetPendingImport,
    revealData,
    markAsNew,
    markAsSeen,
    forgetLastImport,
  };
}

export type { LastImport };
export { useLastImport };
