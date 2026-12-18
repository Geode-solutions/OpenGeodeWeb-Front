import { type AttributeStyle, useAttributeStyle } from "@ogw_front/composables/attribute_style";
import type {
  ComponentAttribute,
  ComponentIds,
} from "@ogw_internal/stores/data_style/remote/model/component_attribute/types";
import { type MaybeRefOrGetter, type UnwrapNestedRefs, reactive, toValue } from "vue";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

type ComponentsAttributeAccess = Pick<
  ComponentAttribute,
  | "name"
  | "setName"
  | "timeStep"
  | "setTimeStep"
  | "item"
  | "setItem"
  | "range"
  | "setRange"
  | "colorMap"
  | "setColorMap"
  | "noDataColor"
  | "setNoDataColor"
>;

// Which components of the model the coloring by attribute is read from, and written to
interface ComponentsTarget {
  modelId: MaybeRefOrGetter<ModelId>;
  componentIds: MaybeRefOrGetter<ComponentIds>;
  // The component the style is read from: none for the components of the type
  referenceId: MaybeRefOrGetter<ModelComponentId | undefined>;
}

// The style of a coloring by attribute of components of a model
function useComponentsAttributeStyle(
  viewerId: ViewerId,
  target: ComponentsTarget,
  attribute: ComponentsAttributeAccess,
): UnwrapNestedRefs<AttributeStyle> {
  function read<Value>(
    get: (modelId: ModelId, componentId?: ModelComponentId) => Value,
  ): () => Value {
    return () => get(toValue(target.modelId), toValue(target.referenceId));
  }

  function write<Value>(
    set: (modelId: ModelId, componentIds: ComponentIds, value: Value) => Promise<unknown>,
  ): (value: Value) => Promise<unknown> {
    return async (value) => {
      await set(toValue(target.modelId), toValue(target.componentIds), value);
    };
  }

  return reactive(
    useAttributeStyle(viewerId, {
      name: read(attribute.name),
      setName: write(attribute.setName),
      timeStep: read(attribute.timeStep),
      setTimeStep: write(attribute.setTimeStep),
      item: read(attribute.item),
      setItem: write(attribute.setItem),
      range: read(attribute.range),
      setRange: async (minimum, maximum) => {
        await attribute.setRange(
          toValue(target.modelId),
          toValue(target.componentIds),
          minimum,
          maximum,
        );
      },
      colorMap: read(attribute.colorMap),
      setColorMap: write(attribute.setColorMap),
      noDataColor: read(attribute.noDataColor),
      setNoDataColor: write(attribute.setNoDataColor),
    }),
  );
}

export { useComponentsAttributeStyle };
export type { ComponentsAttributeAccess, ComponentsTarget };
