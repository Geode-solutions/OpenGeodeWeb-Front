import type { TreeNodeId, TreeViewId } from "@ogw_front/types/identifiers";
import type { Pixels } from "@ogw_front/types/ui";
import type { TreeviewState } from "./types";
import { findView } from "./views_shared";

// The sizes and the scroll of the trees, as the user left them
function useTreeviewViewSettings(state: TreeviewState): {
  setPanelWidth: (width: Pixels) => void;
  setAdditionalPanelWidth: (width: Pixels) => void;
  setScrollTop: (viewId: TreeViewId, scrollTop: Pixels) => void;
  setOpened: (viewId: TreeViewId, opened: readonly TreeNodeId[]) => void;
  setFoldedSections: (viewId: TreeViewId, sectionIds: readonly TreeNodeId[]) => void;
  setRowHeights: (heights: readonly Pixels[]) => void;
} {
  function setPanelWidth(width: Pixels): void {
    state.panelWidth.value = width;
  }

  function setAdditionalPanelWidth(width: Pixels): void {
    state.additionalPanelWidth.value = width;
  }

  function setScrollTop(viewId: TreeViewId, scrollTop: Pixels): void {
    const view = findView(state, viewId);
    if (view) {
      view.scrollTop = scrollTop;
    }
  }

  function setOpened(viewId: TreeViewId, opened: readonly TreeNodeId[]): void {
    const view = findView(state, viewId);
    if (view) {
      view.opened = [...opened];
    }
  }

  function setFoldedSections(viewId: TreeViewId, sectionIds: readonly TreeNodeId[]): void {
    const view = findView(state, viewId);
    if (view) {
      view.folded_sections = [...sectionIds];
    }
  }

  function setRowHeights(heights: readonly Pixels[]): void {
    state.rowHeights.value = [...heights];
  }

  return {
    setPanelWidth,
    setAdditionalPanelWidth,
    setScrollTop,
    setOpened,
    setFoldedSections,
    setRowHeights,
  };
}

export { useTreeviewViewSettings };
