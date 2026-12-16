// Local imports
import type { GeodeObjectTyped, TreeNodeId } from "@ogw_front/types/identifiers";
// Third party imports
import { type Ref, ref } from "vue";
import type { FileName } from "@ogw_front/types/files";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import type { TreeNode } from "@ogw_front/types/tree";
import type { ViewerRecord } from "./types";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

// A file being imported: shown in its type group while the back-end converts it, before its data exist
interface PendingImport extends TreeNode, GeodeObjectTyped {
  loading: true;
}

interface ImportState {
  pendingImports: Ref<PendingImport[]>;
  whilePendingImport: <Result>(
    geodeObjectType: GeodeObjectType,
    filename: FileName,
    conversion: Promise<Result>,
  ) => Promise<Result>;
}

// An import is not specific to a viewer: it is listed in the tree of every viewer, by the viewers store
function useImportState(viewers: Ref<readonly ViewerRecord[]>): ImportState {
  // One list serves every viewer: an import is applied to all of them, so each tree shows the same pending files
  const pendingImports = ref<PendingImport[]>([]);
  let lastPendingImport = 0;

  function removePendingImport(id: TreeNodeId): void {
    pendingImports.value = pendingImports.value.filter((pending) => pending.id !== id);
    // Its type group shown or hidden as a whole may have selected it
    for (const viewer of viewers.value) {
      const treeviewStore = useTreeviewStore(viewer.id);
      if (treeviewStore.selection.includes(id)) {
        treeviewStore.selection = treeviewStore.selection.filter(
          (selectionId) => selectionId !== id,
        );
      }
    }
  }

  // The file is listed in the tree, by its name, until its conversion is done
  async function whilePendingImport<Result>(
    geodeObjectType: GeodeObjectType,
    filename: FileName,
    conversion: Promise<Result>,
  ): Promise<Result> {
    lastPendingImport += 1;
    const id = `pending-import-${lastPendingImport}`;
    const title = filename.split("/").pop() ?? filename;
    pendingImports.value.push({ id, title, geode_object_type: geodeObjectType, loading: true });
    try {
      const result = await conversion;
      return result;
    } finally {
      removePendingImport(id);
    }
  }

  return { pendingImports, whilePendingImport };
}

export type { ImportState, PendingImport };
export { useImportState };
