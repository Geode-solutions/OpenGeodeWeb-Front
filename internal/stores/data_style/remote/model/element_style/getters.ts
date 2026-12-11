import type { ColorRGBA, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { ElementSize, ElementStyle, ElementStyleConfig, ElementStyleGetter } from "./types";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { AttributeState } from "@ogw_internal/stores/data_style/remote/attribute_types";
import type { ColoringType } from "@ogw_front/types/attribute";
import { useRemoteElementAttributeGetters } from "./attribute_getters";
import { useRemoteElementStyle } from "./style";

interface ElementStyleGetters extends ReturnType<typeof useRemoteElementAttributeGetters> {
  style: ElementStyleGetter<ElementStyle>;
  visibility: ElementStyleGetter<Visibility>;
  size: ElementStyleGetter<ElementSize>;
  color: ElementStyleGetter<ColorRGBA>;
  activeColoring: ElementStyleGetter<ColoringType>;
}

// The style of an element of a model, falling back to its defaults
export function useRemoteElementStyleGetters(config: ElementStyleConfig): ElementStyleGetters {
  const { sizeKey, defaults } = config;
  const style = useRemoteElementStyle(config);
  function vertexAttribute(modelId: ModelId, componentId?: ModelComponentId): AttributeState {
    return style(modelId, componentId).coloring?.vertex ?? {};
  }

  return {
    style,
    visibility: (modelId, componentId) =>
      style(modelId, componentId).visibility ?? defaults.visibility,
    size: (modelId, componentId) => style(modelId, componentId)[sizeKey] ?? defaults.size,
    color: (modelId, componentId) =>
      style(modelId, componentId).coloring?.constant ?? defaults.color,
    activeColoring: (modelId, componentId) =>
      style(modelId, componentId).coloring?.active ?? "constant",
    ...useRemoteElementAttributeGetters(vertexAttribute),
  };
}
