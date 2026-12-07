import type { AttributeItem, AttributeName } from "@geode/opengeodeweb-viewer/schema_types";
import type { ComponentAttribute, ComponentIds } from "./types";
import type { ModelId } from "@ogw_front/types/identifiers";
import type { useRemoteComponentAttributeApply } from "./apply";
import type { useRemoteComponentAttributeGetters } from "./getters";
import type { useRemoteComponentAttributeMutations } from "./mutations";

type ComponentAttributeSetters = Pick<
  ComponentAttribute,
  "setName" | "setItem" | "setRange" | "setColorMap" | "setNoDataColor"
>;

interface ComponentAttributeSettersSource {
  getters: ReturnType<typeof useRemoteComponentAttributeGetters>;
  mutations: ReturnType<typeof useRemoteComponentAttributeMutations>;
  applyAttribute: ReturnType<typeof useRemoteComponentAttributeApply>;
}

// The attribute and item the first component shows
function currentAttribute(
  getters: ReturnType<typeof useRemoteComponentAttributeGetters>,
  modelId: ModelId,
  componentIds: ComponentIds,
): { name: AttributeName | undefined; item: AttributeItem } {
  return {
    name: getters.name(modelId, componentIds[0]),
    item: getters.item(modelId, componentIds[0]),
  };
}

// Each change is stored, then the attribute is sent again as the first component has it
export function useRemoteComponentAttributeSetters({
  getters,
  mutations,
  applyAttribute,
}: ComponentAttributeSettersSource): ComponentAttributeSetters {
  const { mutateStyle, mutateStoredConfig } = mutations;

  return {
    setName: async (modelId, componentIds, name): Promise<boolean> => {
      const item = getters.lastItem(modelId, componentIds[0], name);
      await mutateStyle(modelId, componentIds, { name, item });
      return applyAttribute(modelId, componentIds);
    },
    setItem: async (modelId, componentIds, item): Promise<boolean> => {
      await mutateStyle(modelId, componentIds, { item });
      return applyAttribute(modelId, componentIds);
    },
    setRange: async (modelId, componentIds, minimum, maximum): Promise<boolean> => {
      const attribute = currentAttribute(getters, modelId, componentIds);
      await mutateStoredConfig(modelId, componentIds, attribute, { minimum, maximum });
      return applyAttribute(modelId, componentIds);
    },
    setColorMap: async (modelId, componentIds, colorMap): Promise<boolean> => {
      const attribute = currentAttribute(getters, modelId, componentIds);
      await mutateStoredConfig(modelId, componentIds, attribute, { colorMap });
      return applyAttribute(modelId, componentIds);
    },
    setNoDataColor: async (modelId, componentIds, no_data_color): Promise<boolean> => {
      const attribute = currentAttribute(getters, modelId, componentIds);
      const { name, item } = attribute;
      const storedConfig = getters.storedConfig(modelId, componentIds[0], name, item);
      await mutateStoredConfig(modelId, componentIds, attribute, {
        ...storedConfig,
        no_data_color,
      });
      return applyAttribute(modelId, componentIds);
    },
  };
}
