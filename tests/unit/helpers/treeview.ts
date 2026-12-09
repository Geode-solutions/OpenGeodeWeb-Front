// Local imports
import type { OpenedView } from "@ogw_internal/database/tables/treeview_config";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

function openTrees(): ReturnType<typeof useTreeviewStore> {
  const treeviewStore = useTreeviewStore();
  treeviewStore.displayAdditionalTree("a", "corbi", "BRep");
  treeviewStore.displayAdditionalTree("b", "cube", "BRep");
  treeviewStore.displayAdditionalTree("c", "test", "BRep");
  return treeviewStore;
}

function sortByTitle(itemA: { title: string }, itemB: { title: string }): number {
  return itemA.title.localeCompare(itemB.title, undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

function openedView(id: string): OpenedView | undefined {
  return useTreeviewStore().opened_views.find((view) => view.id === id);
}

function pending(
  id: string,
  geodeObjectType: "PolygonalSurface3D" | "BRep",
): { id: string; title: string; geode_object_type: "PolygonalSurface3D" | "BRep" } {
  return { id, title: `${id}.file`, geode_object_type: geodeObjectType };
}

export { openTrees, openedView, pending, sortByTitle };
