import type { ModelComponentId, ModelId, TreeNodeId } from "@ogw_front/types/identifiers";
import { useModelComponentTypes, useModelSelection } from "./selection";
import type { ModelComponentType } from "@ogw_front/types/model";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useDataStyleState } from "@ogw_internal/stores/data_style/state";

interface ModelComponentsVisibilityGetters {
  modelComponentVisibility: (modelId: ModelId, componentId: ModelComponentId) => Visibility;
  modelComponentTypeVisibility: (modelId: ModelId, componentType: ModelComponentType) => Visibility;
  modelComponentsVisibility: (modelId: ModelId) => Visibility;
}

// A component, or a component type, is visible when it is selected in the model tree
export function useModelComponentsVisibilityGetters(
  viewerId: ViewerId,
): ModelComponentsVisibilityGetters {
  const dataStyleState = useDataStyleState(viewerId);

  function isSelected(modelId: ModelId, id: TreeNodeId): Visibility {
    return useModelSelection(viewerId, modelId, dataStyleState).value.includes(id);
  }

  // Visible when every component of the model is
  function modelComponentsVisibility(modelId: ModelId): Visibility {
    const componentTypes = useModelComponentTypes(modelId);
    if (componentTypes.value.length === 0) {
      return false;
    }
    return componentTypes.value.every((componentType) => isSelected(modelId, componentType));
  }

  return {
    modelComponentVisibility: isSelected,
    modelComponentTypeVisibility: isSelected,
    modelComponentsVisibility,
  };
}
