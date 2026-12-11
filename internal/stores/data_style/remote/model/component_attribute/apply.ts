import type { ComponentAttribute, ComponentIds } from "./types";
import type { AttributeInput } from "@ogw_internal/stores/data_style/remote/attribute_types";
import type { ModelId } from "@ogw_front/types/identifiers";
import { isAttributeValid } from "@ogw_internal/stores/data_style/remote/attribute_valid";
import type { useRemoteComponentAttributeGetters } from "./getters";

type ApplyAttribute = (modelId: ModelId, componentIds: ComponentIds) => Promise<boolean>;

// The components are colored as their first one: true when the attribute was sent to the viewer
export function useRemoteComponentAttributeApply(
  getters: ReturnType<typeof useRemoteComponentAttributeGetters>,
  setAttribute: ComponentAttribute["setAttribute"],
): ApplyAttribute {
  return async (modelId, componentIds) => {
    const [referenceId] = componentIds;
    const name = getters.name(modelId, referenceId);
    const item = getters.item(modelId, referenceId);
    const { minimum, maximum, colorMap, no_data_color } = getters.storedConfig(
      modelId,
      referenceId,
      name,
      item,
    );
    const attribute: AttributeInput = { name, item, minimum, maximum, colorMap, no_data_color };
    if (!isAttributeValid(attribute)) {
      return false;
    }
    await setAttribute(modelId, componentIds, attribute);
    return true;
  };
}
