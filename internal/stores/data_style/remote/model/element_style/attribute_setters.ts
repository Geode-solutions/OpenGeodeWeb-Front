import type { AttributeColorMap, ColoringType } from "@ogw_front/types/attribute";
import type {
  AttributeItem,
  AttributeName,
  AttributeRangeMaximum,
  AttributeRangeMinimum,
  ColorRGBA,
} from "@geode/opengeodeweb-viewer/schema_types";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { ElementStyleMutation } from "./types";
import type { NonEmptyArray } from "@ogw_front/utils/arrays";
import type { useRemoteElementAttributeApply } from "./attribute_apply";
import type { useRemoteElementAttributeMutations } from "./attribute_mutations";
import type { useRemoteElementStyleGetters } from "./getters";
import type { useRemoteElementStyleSetters } from "./setters";

type ComponentIds = NonEmptyArray<ModelComponentId>;
type AttributeSetter<Value> = (
  modelId: ModelId,
  componentIds: ComponentIds,
  value: Value,
) => Promise<unknown>;

interface ElementAttributeSetters {
  setActiveColoring: AttributeSetter<ColoringType>;
  setVertexAttributeName: AttributeSetter<AttributeName>;
  setVertexAttributeItem: AttributeSetter<AttributeItem>;
  setVertexAttributeRange: (
    modelId: ModelId,
    componentIds: ComponentIds,
    minimum: AttributeRangeMinimum,
    maximum: AttributeRangeMaximum,
  ) => Promise<unknown>;
  setVertexAttributeColorMap: AttributeSetter<AttributeColorMap>;
  setVertexAttributeNoDataColor: AttributeSetter<ColorRGBA>;
}

interface ElementAttributeSettersSource {
  getters: ReturnType<typeof useRemoteElementStyleGetters>;
  mutateElement: ElementStyleMutation;
  setters: ReturnType<typeof useRemoteElementStyleSetters>;
  applyVertexAttribute: ReturnType<typeof useRemoteElementAttributeApply>;
  mutations: ReturnType<typeof useRemoteElementAttributeMutations>;
}

// The coloring of components: constant, or by a vertex attribute
export function useRemoteElementAttributeSetters({
  getters,
  mutateElement,
  setters,
  applyVertexAttribute,
  mutations,
}: ElementAttributeSettersSource): ElementAttributeSetters {
  const { mutateVertexAttribute, mutateStoredConfig } = mutations;

  return {
    setActiveColoring: async (modelId, componentIds, activeColoring): Promise<unknown> => {
      await mutateElement(modelId, componentIds, { coloring: { active: activeColoring } });
      if (activeColoring === "vertex") {
        const result = await applyVertexAttribute(modelId, componentIds);
        return result;
      }
      const result = await setters.setColor(
        modelId,
        componentIds,
        getters.color(modelId, componentIds[0]),
      );
      return result;
    },
    setVertexAttributeName: async (modelId, componentIds, name): Promise<unknown> => {
      const item = getters.lastItem(modelId, componentIds[0], name);
      await mutateVertexAttribute(modelId, componentIds, { name, item });
      return applyVertexAttribute(modelId, componentIds);
    },
    setVertexAttributeItem: async (modelId, componentIds, item): Promise<unknown> => {
      await mutateVertexAttribute(modelId, componentIds, { item });
      return applyVertexAttribute(modelId, componentIds);
    },
    setVertexAttributeRange: async (modelId, componentIds, minimum, maximum): Promise<unknown> => {
      await mutateStoredConfig(modelId, componentIds, { minimum, maximum });
      return applyVertexAttribute(modelId, componentIds);
    },
    setVertexAttributeColorMap: async (modelId, componentIds, colorMap): Promise<unknown> => {
      await mutateStoredConfig(modelId, componentIds, { colorMap });
      return applyVertexAttribute(modelId, componentIds);
    },
    setVertexAttributeNoDataColor: async (
      modelId,
      componentIds,
      no_data_color,
    ): Promise<unknown> => {
      await mutateStoredConfig(modelId, componentIds, { no_data_color });
      return applyVertexAttribute(modelId, componentIds);
    },
  };
}
