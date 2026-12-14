import type { ModelId, TreeViewId } from "@ogw_front/types/identifiers";
import { findView, removeView } from "./views_shared";
import type { TreeViewIndex } from "@ogw_front/types/tree";
import type { TreeviewState } from "./types";
import { defaultOpenedViews } from "./state";

function useTreeviewViews(state: TreeviewState): {
  closeView: (id: TreeViewId) => void;
  toggleView: (id: TreeViewId) => void;
  moveView: (from_index: TreeViewIndex, to_index: TreeViewIndex) => void;
  displayFileTree: () => void;
  setHoveredModel: (id: ModelId | undefined) => void;
} {
  function closeView(id: TreeViewId): void {
    removeView(state, id);
  }

  function toggleView(id: TreeViewId): void {
    if (findView(state, id)) {
      closeView(id);
    } else if (id === "main") {
      state.opened_views.value.unshift(...defaultOpenedViews());
    }
  }

  // The objects tree keeps its place, first: only the model trees move
  function moveView(from_index: TreeViewIndex, to_index: TreeViewIndex): void {
    const moved = state.opened_views.value[from_index];
    const target = state.opened_views.value[to_index];
    if (moved && target && moved.id !== "main" && target.id !== "main") {
      const [element] = state.opened_views.value.splice(from_index, 1);
      if (element) {
        state.opened_views.value.splice(to_index, 0, element);
      }
    }
  }

  function displayFileTree(): void {
    state.opened_views.value = defaultOpenedViews();
  }

  function setHoveredModel(id: ModelId | undefined): void {
    state.hoveredModelId.value = id;
  }

  return { closeView, toggleView, moveView, displayFileTree, setHoveredModel };
}

export { useTreeviewViews };
