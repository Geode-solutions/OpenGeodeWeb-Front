import type { FileName } from "@ogw_front/types/files";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import type { TreeNodeId } from "@ogw_front/types/identifiers";
import type { TreeviewState } from "./types";
import { revealImportedRow } from "./last_import";

function removePendingImport(state: TreeviewState, id: TreeNodeId): void {
  state.pendingImports.value = state.pendingImports.value.filter((pending) => pending.id !== id);
  // Its type group shown or hidden as a whole may have selected it
  if (state.selection.value.includes(id)) {
    state.selection.value = state.selection.value.filter((selectionId) => selectionId !== id);
  }
  // Its data may be sorted elsewhere: the tree scrolls to the first one in its place
  if (state.rowToReveal.value === id) {
    state.rowToReveal.value = undefined;
  }
}

function useTreeviewPendingImports(state: TreeviewState): {
  whilePendingImport: <Result>(
    geodeObjectType: GeodeObjectType,
    filename: FileName,
    conversion: Promise<Result>,
  ) => Promise<Result>;
} {
  let lastPendingImport = 0;

  // The file is listed in the tree, by its name, until its conversion is done
  async function whilePendingImport<Result>(
    geodeObjectType: GeodeObjectType,
    filename: FileName,
    conversion: Promise<Result>,
  ): Promise<Result> {
    lastPendingImport += 1;
    const id = `pending-import-${lastPendingImport}`;
    const title = filename.split("/").pop() ?? filename;
    state.pendingImports.value.push({
      id,
      title,
      geode_object_type: geodeObjectType,
      loading: true,
    });
    revealImportedRow(state, geodeObjectType, id);
    try {
      const result = await conversion;
      return result;
    } finally {
      removePendingImport(state, id);
    }
  }

  return { whilePendingImport };
}

export { useTreeviewPendingImports };
