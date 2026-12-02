import { type ComponentStyleFunctions, dispatchToComponentTypes } from "./visibility_dispatch";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import { MESH_COMPONENT_TYPES } from "@ogw_front/utils/default_styles";
import type { ModelComponentType } from "@ogw_front/types/model";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useDataStore } from "@ogw_front/stores/data";
import { useModelCommonStyle } from "@ogw_internal/stores/data_style/model/common";

interface ModelComponentsVisibilitySetters {
  setModelComponentsVisibility: (
    modelId: ModelId,
    componentIds: ModelComponentId[],
    visibility: Visibility,
  ) => Promise<unknown[]>;
  setModelComponentTypeVisibility: (
    modelId: ModelId,
    componentType: ModelComponentType,
    visibility: Visibility,
  ) => Promise<void>;
  setModelAllComponentsVisibility: (modelId: ModelId, visibility: Visibility) => Promise<unknown[]>;
}

async function dispatchVisibility(
  componentStyleFunctions: ComponentStyleFunctions,
  modelId: ModelId,
  componentIds: ModelComponentId[],
  visibility: Visibility,
): Promise<unknown> {
  const result = await dispatchToComponentTypes(
    modelId,
    componentIds,
    "Visibility",
    { componentStyleFunctions },
    visibility,
  );
  return result;
}

// The ids of the model tree are components, or component types standing for all their components
export function useModelComponentsVisibilitySetters(
  viewerId: ViewerId,
  componentStyleFunctions: ComponentStyleFunctions,
): ModelComponentsVisibilitySetters {
  const dataStore = useDataStore();
  const modelCommonStyle = useModelCommonStyle(viewerId);

  async function setModelComponentTypeVisibility(
    modelId: ModelId,
    componentType: ModelComponentType,
    visibility: Visibility,
  ): Promise<void> {
    await modelCommonStyle.mutateModelComponentTypeStyle(modelId, componentType, { visibility });
    const idsForType = await dataStore.getMeshComponentGeodeIds(modelId, componentType);
    if (idsForType.length > 0) {
      await dispatchVisibility(componentStyleFunctions, modelId, idsForType, visibility);
    }
  }

  async function setModelComponentsVisibility(
    modelId: ModelId,
    componentIds: ModelComponentId[],
    visibility: Visibility,
  ): Promise<unknown[]> {
    const typeIds = componentIds.filter((id) => MESH_COMPONENT_TYPES.includes(id));
    const individualIds = componentIds.filter((id) => !MESH_COMPONENT_TYPES.includes(id));
    const promises: Promise<unknown>[] = typeIds.map(async (typeId) => {
      await setModelComponentTypeVisibility(modelId, typeId, visibility);
    });
    if (individualIds.length > 0) {
      promises.push(
        dispatchVisibility(componentStyleFunctions, modelId, individualIds, visibility),
      );
    }
    const results = await Promise.all(promises);
    return results;
  }

  return {
    setModelComponentsVisibility,
    setModelComponentTypeVisibility,
    setModelAllComponentsVisibility: async (modelId, visibility): Promise<unknown[]> => {
      const results = await setModelComponentsVisibility(modelId, MESH_COMPONENT_TYPES, visibility);
      return results;
    },
  };
}
