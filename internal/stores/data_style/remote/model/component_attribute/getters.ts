import type { AttributeGetter, ComponentAttribute, ComponentAttributeConfig } from "./types";
import type { AttributeItem, AttributeName } from "@geode/opengeodeweb-viewer/schema_types";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import { currentConfigOf, itemOf, lastItemOf, storedConfigOf } from "./attribute_state";
import type { AttributeRange } from "@ogw_front/types/attribute";
import type { AttributeState } from "@ogw_internal/stores/data_style/remote/attribute_types";
import { useRemoteAttributeTimeStepStyle } from "@ogw_internal/stores/data_style/remote/time_step";

type ComponentAttributeGetters = Pick<
  ComponentAttribute,
  "name" | "item" | "range" | "colorMap" | "noDataColor" | "timeStep" | "storedConfig"
> & {
  attribute: AttributeGetter<AttributeState>;
  lastItem: (
    modelId: ModelId,
    componentId: ModelComponentId | undefined,
    name: AttributeName | undefined,
  ) => AttributeItem;
};

// The attribute coloring of components, read from their style
export function useRemoteComponentAttributeGetters({
  viewerId,
  schema,
  element,
  coloring,
}: ComponentAttributeConfig): ComponentAttributeGetters {
  const { attributeTimeStep } = useRemoteAttributeTimeStepStyle(viewerId);

  function attribute(modelId: ModelId, componentId?: ModelComponentId): AttributeState {
    // oxlint-disable-next-line no-unsafe-type-assertion -- the coloring of an element is defined by the data style schema.
    return coloring(modelId, componentId)[element] as AttributeState;
  }

  return {
    attribute,
    name: (modelId, componentId) => attribute(modelId, componentId).name,
    item: (modelId, componentId) => itemOf(attribute(modelId, componentId)),
    lastItem: (modelId, componentId, name) => lastItemOf(attribute(modelId, componentId), name),
    storedConfig: (modelId, componentId, name, item) =>
      storedConfigOf(attribute(modelId, componentId), name, item),
    range: (modelId, componentId): AttributeRange => {
      const { minimum, maximum } = currentConfigOf(attribute(modelId, componentId));
      return [minimum, maximum];
    },
    colorMap: (modelId, componentId) => currentConfigOf(attribute(modelId, componentId)).colorMap,
    noDataColor: (modelId, componentId) =>
      currentConfigOf(attribute(modelId, componentId)).no_data_color,
    timeStep: (modelId, componentId) =>
      attributeTimeStep(modelId, schema.$id, attribute(modelId, componentId).name),
  };
}
