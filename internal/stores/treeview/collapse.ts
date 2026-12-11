import type { TreeViewId } from "@ogw_front/types/identifiers";
import type { TreeviewState } from "./types";
import { findView } from "./views_shared";

// A collapsed model tree stays open with its state
function useTreeviewCollapse(state: TreeviewState): {
  setCollapsed: (id: TreeViewId, collapsed: boolean) => void;
  toggleCollapsed: (id: TreeViewId) => void;
  setAllCollapsed: (collapsed: boolean) => void;
} {
  function setCollapsed(id: TreeViewId, collapsed: boolean): void {
    const existing = findView(state, id);
    if (existing) {
      existing.collapsed = collapsed;
    }
  }

  function toggleCollapsed(id: TreeViewId): void {
    setCollapsed(id, findView(state, id)?.collapsed !== true);
  }

  function setAllCollapsed(collapsed: boolean): void {
    for (const view of state.opened_views.value) {
      if (view.type !== "object") {
        view.collapsed = collapsed;
      }
    }
  }

  return { setCollapsed, toggleCollapsed, setAllCollapsed };
}

export { useTreeviewCollapse };
