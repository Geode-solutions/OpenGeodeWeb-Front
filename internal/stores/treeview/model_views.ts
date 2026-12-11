import type { CssColor, Title } from "@ogw_front/types/ui";
import type { ModelId, TreeViewId } from "@ogw_front/types/identifiers";
import type { ReadonlyOpenedView, TreeviewState } from "./types";
import { findView, removeView } from "./views_shared";
import {
  nextModelTreeColor,
  physicalPropertiesViewId,
  viewModelId,
} from "@ogw_front/utils/treeview";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import type { OpenedView } from "@ogw_internal/database/tables/treeview_config";

// The trees of a model share its color: the one of its opened trees (model tree, physical properties)
function modelTreeColor(state: TreeviewState, modelId: ModelId): CssColor | undefined {
  return state.opened_views.value.find(
    (view: ReadonlyOpenedView) => view.type !== "object" && viewModelId(view) === modelId,
  )?.color;
}

// Opens a tree of a model next to the objects tree, or closes it when already opened
function toggleModelView(
  state: TreeviewState,
  view: Omit<OpenedView, "scrollTop" | "opened" | "color">,
): void {
  if (findView(state, view.id)) {
    removeView(state, view.id);
    return;
  }
  state.additionalPanelWidth.value = state.panelWidth.value;
  state.opened_views.value.push({
    ...view,
    scrollTop: 0,
    opened: [],
    color:
      modelTreeColor(state, viewModelId(view)) ??
      nextModelTreeColor(state.opened_views.value.map((openedView) => openedView.color)),
  });
}

function useTreeviewModelViews(state: TreeviewState): {
  viewColor: (viewId: TreeViewId) => CssColor | undefined;
  openedModelColor: (modelId: ModelId) => CssColor | undefined;
  displayAdditionalTree: (
    id: ModelId,
    title: Title | undefined,
    geodeObjectType: GeodeObjectType,
  ) => void;
  displayPhysicalPropertiesTree: (
    modelId: ModelId,
    title: Title | undefined,
    geodeObjectType: GeodeObjectType | undefined,
  ) => void;
} {
  // The color of an opened tree, undefined while it is closed
  function viewColor(viewId: TreeViewId): CssColor | undefined {
    return findView(state, viewId)?.color;
  }

  function openedModelColor(modelId: ModelId): CssColor | undefined {
    return modelTreeColor(state, modelId);
  }

  function displayAdditionalTree(
    id: ModelId,
    title: Title | undefined,
    geodeObjectType: GeodeObjectType,
  ): void {
    toggleModelView(state, {
      type: "component",
      id,
      title: title ?? id,
      geode_object_type: geodeObjectType,
    });
  }

  // The physical properties of a model, in their own tree
  function displayPhysicalPropertiesTree(
    modelId: ModelId,
    title: Title | undefined,
    geodeObjectType: GeodeObjectType | undefined,
  ): void {
    toggleModelView(state, {
      type: "physical_properties",
      id: physicalPropertiesViewId(modelId),
      model_id: modelId,
      title: title ?? modelId,
      geode_object_type: geodeObjectType,
    });
  }

  return { viewColor, openedModelColor, displayAdditionalTree, displayPhysicalPropertiesTree };
}

export { useTreeviewModelViews };
