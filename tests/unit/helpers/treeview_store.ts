// Local imports
import type { OpenedView } from "@ogw_internal/database/tables/treeview_config";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

// The tree opened in the treeview with this id, if any
function openedView(id: string): OpenedView | undefined {
  return useTreeviewStore("viewer_1").opened_views.find((view) => view.id === id);
}

function addMesh(dataId: string): void {
  useTreeviewStore("viewer_1").addItem("PointSet3D", dataId, dataId, dataId, "mesh");
}

function sortByTitle(itemA: { title: string }, itemB: { title: string }): number {
  return itemA.title.localeCompare(itemB.title, undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

export { addMesh, openedView, sortByTitle };
