import { type ComponentStyleFunctions, dispatchToComponentTypes } from "./visibility_dispatch";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import { MESH_COMPONENT_TYPES } from "@ogw_front/utils/default_styles";
import type { ModelComponentType } from "@ogw_front/types/model";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useDataStore } from "@ogw_front/stores/data";
import { useRemoteModelCommonStyle } from "@ogw_internal/stores/data_style/remote/model/common";

interface ModelComponentsVisibilitySetters {
  setModelComponentsRemoteVisibility: (
    modelId: ModelId,
    componentIds: ModelComponentId[],
    visibility: Visibility,
  ) => Promise<unknown[]>;
  setModelComponentTypeRemoteVisibility: (
    modelId: ModelId,
    componentType: ModelComponentType,
    visibility: Visibility,
  ) => Promise<void>;
  setModelRemoteAllComponentsVisibility: (
    modelId: ModelId,
    visibility: Visibility,
  ) => Promise<unknown[]>;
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
export function useRemoteModelComponentsVisibilitySetters(
  viewerId: ViewerId,
  componentStyleFunctions: ComponentStyleFunctions,
): ModelComponentsVisibilitySetters {
  const dataStore = useDataStore();
  const modelCommonStyle = useRemoteModelCommonStyle(viewerId);

  async function setModelComponentTypeRemoteVisibility(
    modelId: ModelId,
    componentType: ModelComponentType,
    visibility: Visibility,
  ): Promise<void> {
    await modelCommonStyle.mutateModelComponentTypeRemoteStyle(modelId, componentType, {
      visibility,
    });
    const idsForType = await dataStore.getMeshComponentGeodeIds(modelId, componentType);
    if (idsForType.length > 0) {
      await dispatchVisibility(componentStyleFunctions, modelId, idsForType, visibility);
    }
  }

  async function setModelComponentsRemoteVisibility(
    modelId: ModelId,
    componentIds: ModelComponentId[],
    visibility: Visibility,
  ): Promise<unknown[]> {
    const typeIds = componentIds.filter((id) => MESH_COMPONENT_TYPES.includes(id));
    const individualIds = componentIds.filter((id) => !MESH_COMPONENT_TYPES.includes(id));
    const promises: Promise<unknown>[] = typeIds.map(async (typeId) => {
      await setModelComponentTypeRemoteVisibility(modelId, typeId, visibility);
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
    setModelComponentsRemoteVisibility,
    setModelComponentTypeRemoteVisibility,
    setModelRemoteAllComponentsVisibility: async (modelId, visibility): Promise<unknown[]> => {
      const results = await setModelComponentsRemoteVisibility(
        modelId,
        MESH_COMPONENT_TYPES,
        visibility,
      );
      return results;
    },
  };
}
