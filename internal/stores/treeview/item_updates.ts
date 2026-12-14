import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { DataName } from "@ogw_front/types/data";
import type { TreeviewState } from "./types";
import { sortByTitle } from "./items";
import { viewModelId } from "@ogw_front/utils/treeview";

function useTreeviewItemUpdates(state: TreeviewState): {
  renameItem: (dataId: DataId, newName: DataName) => void;
  untilLoaded: <Result>(dataId: DataId, importing: Promise<Result>) => Promise<Result>;
} {
  // The trees of a renamed model take its new name
  function renameItem(dataId: DataId, newName: DataName): void {
    const group = state.items.value.find((item) =>
      item.children.some((child) => child.id === dataId),
    );
    const renamed = group?.children.find((child) => child.id === dataId);
    if (group && renamed) {
      renamed.title = newName;
      sortByTitle(group.children);
    }
    for (const view of state.opened_views.value) {
      if (view.type !== "object" && viewModelId(view) === dataId) {
        view.title = newName;
      }
    }
  }

  // Added as loading, a data stops loading once its import is done, or has failed
  async function untilLoaded<Result>(dataId: DataId, importing: Promise<Result>): Promise<Result> {
    try {
      const result = await importing;
      return result;
    } finally {
      const child = state.items.value
        .flatMap((group) => group.children)
        .find((childItem) => childItem.id === dataId);
      if (child) {
        child.loading = false;
      }
    }
  }

  return { renameItem, untilLoaded };
}

export { useTreeviewItemUpdates };
