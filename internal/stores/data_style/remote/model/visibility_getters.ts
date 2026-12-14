import type { ModelComponentId, ModelId, TreeNodeId } from "@ogw_front/types/identifiers";
import { useRemoteModelComponentTypes, useRemoteModelSelection } from "./selection";
import type { ModelComponentType } from "@ogw_front/types/model";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";

interface ModelComponentsVisibilityGetters {
  modelComponentRemoteVisibility: (modelId: ModelId, componentId: ModelComponentId) => Visibility;
  modelComponentTypeRemoteVisibility: (
    modelId: ModelId,
    componentType: ModelComponentType,
  ) => Visibility;
  modelComponentsRemoteVisibility: (modelId: ModelId) => Visibility;
}

// A component, or a component type, is visible when it is selected in the model tree
export function useRemoteModelComponentsVisibilityGetters(
  viewerId: ViewerId,
): ModelComponentsVisibilityGetters {
  const dataStyleState = useRemoteDataStyleState(viewerId);

  function isSelected(modelId: ModelId, id: TreeNodeId): Visibility {
    return useRemoteModelSelection(viewerId, modelId, dataStyleState).value.includes(id);
  }

  // Visible when every component of the model is
  function modelComponentsRemoteVisibility(modelId: ModelId): Visibility {
    const componentTypes = useRemoteModelComponentTypes(modelId);
    if (componentTypes.value.length === 0) {
      return false;
    }
    return componentTypes.value.every((componentType) => isSelected(modelId, componentType));
  }

  return {
    modelComponentRemoteVisibility: isSelected,
    modelComponentTypeRemoteVisibility: isSelected,
    modelComponentsRemoteVisibility,
  };
}
