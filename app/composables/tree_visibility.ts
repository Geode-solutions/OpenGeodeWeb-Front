import { compareSelections, isObjectTreeRowViewable } from "@ogw_front/utils/treeview";
import type { DisplayItem } from "@ogw_front/composables/virtual_tree";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

// The data selected in the objects tree of a viewer are the ones it shows
function useTreeVisibility(viewerId: ViewerId): { isRowViewable: (row: DisplayItem) => boolean } {
  const dataStore = useDataStore();
  const treeviewStore = useTreeviewStore(viewerId);
  const dataStyleStore = useDataStyleStore(viewerId);
  const hybridViewerStore = useHybridViewerStore(viewerId);

  watch(
    () => treeviewStore.selection,
    async (current, previous) => {
      const { added, removed } = compareSelections(current, previous);

      const allObjectIds = new Set(
        treeviewStore.items.flatMap((group) => group.children.map((child) => child.id)),
      );

      const updates = [
        ...added
          .filter((id) => allObjectIds.has(id))
          .map(async (id) => {
            await dataStyleStore.setVisibility(id, true);
          }),
        ...removed
          .filter((id) => allObjectIds.has(id))
          .map(async (id) => {
            await dataStyleStore.setVisibility(id, false);
          }),
      ];
      await Promise.all(updates);
      void hybridViewerStore.remoteRender();
    },
  );

  // Whether a row has an eye
  function isRowViewable(row: DisplayItem): boolean {
    return isObjectTreeRowViewable(row, dataStore.isViewable);
  }

  return { isRowViewable };
}

export { useTreeVisibility };
