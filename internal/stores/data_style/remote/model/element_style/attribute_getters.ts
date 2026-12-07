import type { AttributeColorMap, AttributeRange } from "@ogw_front/types/attribute";
import type {
  AttributeItem,
  AttributeName,
  ColorRGBA,
} from "@geode/opengeodeweb-viewer/schema_types";
import type {
  AttributeState,
  AttributeStoredConfig,
} from "@ogw_internal/stores/data_style/remote/attribute_types";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { ElementStyleGetter } from "./types";
import { defaultAttributeStoredConfig } from "@ogw_internal/stores/data_style/remote/attribute_default";

interface ElementAttributeGetters {
  vertexAttributeName: ElementStyleGetter<AttributeName | undefined>;
  lastItem: (
    modelId: ModelId,
    componentId: ModelComponentId | undefined,
    name?: AttributeName,
  ) => AttributeItem;
  vertexAttributeItem: ElementStyleGetter<AttributeItem>;
  storedConfig: ElementStyleGetter<AttributeStoredConfig>;
  vertexAttributeRange: ElementStyleGetter<AttributeRange>;
  vertexAttributeColorMap: ElementStyleGetter<AttributeColorMap | undefined>;
  vertexAttributeNoDataColor: ElementStyleGetter<ColorRGBA>;
}

// The vertex attribute coloring of an element, read from its attribute state
export function useRemoteElementAttributeGetters(
  vertexAttribute: ElementStyleGetter<AttributeState>,
): ElementAttributeGetters {
  function lastItem(
    modelId: ModelId,
    componentId: ModelComponentId | undefined,
    name?: AttributeName,
  ): AttributeItem {
    const { storedConfigs } = vertexAttribute(modelId, componentId);
    return name === undefined ? 0 : (storedConfigs?.[name]?.lastItem ?? 0);
  }

  function vertexAttributeItem(modelId: ModelId, componentId?: ModelComponentId): AttributeItem {
    const { name, item } = vertexAttribute(modelId, componentId);
    return item ?? lastItem(modelId, componentId, name);
  }

  function storedConfig(modelId: ModelId, componentId?: ModelComponentId): AttributeStoredConfig {
    const { name, storedConfigs } = vertexAttribute(modelId, componentId);
    const item = vertexAttributeItem(modelId, componentId);
    const config = name === undefined ? undefined : storedConfigs?.[name]?.[item];
    // A stored config may be partial, missing fields fall back to the defaults
    return { ...defaultAttributeStoredConfig(), ...config };
  }

  return {
    vertexAttributeName: (modelId, componentId) => vertexAttribute(modelId, componentId).name,
    lastItem,
    vertexAttributeItem,
    storedConfig,
    vertexAttributeRange: (modelId, componentId): AttributeRange => {
      const { minimum, maximum } = storedConfig(modelId, componentId);
      return [minimum, maximum];
    },
    vertexAttributeColorMap: (modelId, componentId) => storedConfig(modelId, componentId).colorMap,
    vertexAttributeNoDataColor: (modelId, componentId) =>
      storedConfig(modelId, componentId).no_data_color,
  };
}
