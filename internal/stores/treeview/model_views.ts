import type { CssColor, Title } from "@ogw_front/types/ui";
import type { ModelId, TreeViewId } from "@ogw_front/types/identifiers";
import { findView, removeView } from "./views_shared";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import type { TreeviewState } from "./types";
import { nextModelTreeColor } from "@ogw_front/utils/treeview";

function useTreeviewModelViews(state: TreeviewState): {
  viewColor: (viewId: TreeViewId) => CssColor | undefined;
  displayAdditionalTree: (
    id: ModelId,
    title: Title | undefined,
    geodeObjectType: GeodeObjectType,
  ) => void;
} {
  // The color of an opened tree, undefined while it is closed
  function viewColor(viewId: TreeViewId): CssColor | undefined {
    return findView(state, viewId)?.color;
  }

  // Opens the tree of a model next to the objects tree, or closes it when already opened
  function displayAdditionalTree(
    id: ModelId,
    title: Title | undefined,
    geodeObjectType: GeodeObjectType,
  ): void {
    if (findView(state, id)) {
      removeView(state, id);
      return;
    }
    state.additionalPanelWidth.value = state.panelWidth.value;
    state.opened_views.value.push({
      type: "component",
      id,
      title: title ?? id,
      geode_object_type: geodeObjectType,
      scrollTop: 0,
      opened: [],
      color: nextModelTreeColor(state.opened_views.value.map((view) => view.color)),
    });
  }

  return { viewColor, displayAdditionalTree };
}

export { useTreeviewModelViews };
