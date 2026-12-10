import type { ReadonlyOpenedView, TreeviewState } from "./types";
import type { OpenedView } from "@ogw_internal/database/tables/treeview_config";
import type { TreeViewId } from "@ogw_front/types/identifiers";

function findView(state: TreeviewState, viewId: TreeViewId): OpenedView | undefined {
  return state.opened_views.value.find((view: ReadonlyOpenedView) => view.id === viewId);
}

// No mouseleave is sent for an element removed under the cursor: clear the hover here
function clearHoveredModel(state: TreeviewState, id: TreeViewId): void {
  if (state.hoveredModelId.value === id) {
    state.hoveredModelId.value = undefined;
  }
}

function removeView(state: TreeviewState, id: TreeViewId): void {
  clearHoveredModel(state, id);
  state.opened_views.value = state.opened_views.value.filter(
    (view: ReadonlyOpenedView) => view.id !== id,
  );
}

export { clearHoveredModel, findView, removeView };
