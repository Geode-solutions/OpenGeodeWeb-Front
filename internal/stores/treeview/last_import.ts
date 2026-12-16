import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import type { TreeNodeId } from "@ogw_front/types/identifiers";
import type { TreeviewState } from "./types";

// The last import is no longer highlighted: its data are not new anymore
function forgetLastImport(state: TreeviewState): void {
  state.newDataIds.value = [];
  state.revealedGroups.value = [];
  state.rowToReveal.value = undefined;
}

// The group of an imported type is unfolded once per import: folded again by the user meanwhile, it stays folded.
// The tree scrolls to the first row of the import only: its pending file, then the data that replaces it
function revealImportedRow(
  state: TreeviewState,
  geodeObjectType: GeodeObjectType,
  rowId: TreeNodeId,
): void {
  state.rowToReveal.value ??= rowId;
  if (state.revealedGroups.value.includes(geodeObjectType)) {
    return;
  }
  state.revealedGroups.value.push(geodeObjectType);
  const objectsView = state.opened_views.value.find((view) => view.type === "object");
  if (objectsView && !objectsView.opened.includes(geodeObjectType)) {
    objectsView.opened = [...objectsView.opened, geodeObjectType];
  }
}

function dropNewData(state: TreeviewState, dataId: DataId): void {
  state.newDataIds.value = state.newDataIds.value.filter((newId) => newId !== dataId);
}

// What the objects tree highlights of the last import: not saved
function useTreeviewLastImport(state: TreeviewState): {
  whileImporting: <Result>(work: () => Promise<Result>) => Promise<Result>;
  revealImport: (geodeObjectType: GeodeObjectType, rowId: TreeNodeId) => void;
  markAsNew: (dataId: DataId) => void;
  markAsSeen: (dataId: DataId) => void;
} {
  let runningImports = 0;

  // An import started while another one runs joins it: their data are new together
  async function whileImporting<Result>(work: () => Promise<Result>): Promise<Result> {
    if (runningImports === 0) {
      forgetLastImport(state);
    }
    runningImports += 1;
    try {
      const result = await work();
      return result;
    } finally {
      runningImports -= 1;
    }
  }

  function revealImport(geodeObjectType: GeodeObjectType, rowId: TreeNodeId): void {
    revealImportedRow(state, geodeObjectType, rowId);
  }

  function markAsNew(dataId: DataId): void {
    if (!state.newDataIds.value.includes(dataId)) {
      state.newDataIds.value = [...state.newDataIds.value, dataId];
    }
  }

  function markAsSeen(dataId: DataId): void {
    dropNewData(state, dataId);
  }

  return { whileImporting, revealImport, markAsNew, markAsSeen };
}

export { dropNewData, forgetLastImport, revealImportedRow, useTreeviewLastImport };
