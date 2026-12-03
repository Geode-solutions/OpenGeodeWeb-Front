import type { AttributeItem, AttributeName } from "@geode/opengeodeweb-viewer/schema_types";
import type {
  AttributeState,
  AttributeStoredConfig,
} from "@ogw_internal/stores/data_style/remote/attribute_types";
import { defaultAttributeStoredConfig } from "@ogw_internal/stores/data_style/remote/attribute_default";

// The config stored for an item of an attribute, or the default one
function storedConfigOf(
  state: AttributeState,
  name: AttributeName | undefined,
  item: AttributeItem,
): AttributeStoredConfig {
  const config = name === undefined ? undefined : state.storedConfigs?.[name]?.[item];
  return config ?? defaultAttributeStoredConfig();
}

// The item last shown for an attribute, the first one before
function lastItemOf(state: AttributeState, name: AttributeName | undefined): AttributeItem {
  const nameConfig = name === undefined ? undefined : state.storedConfigs?.[name];
  return nameConfig?.lastItem ?? 0;
}

function itemOf(state: AttributeState): AttributeItem {
  return state.item ?? lastItemOf(state, state.name);
}

// The config of the item shown
function currentConfigOf(state: AttributeState): AttributeStoredConfig {
  return storedConfigOf(state, state.name, itemOf(state));
}

export { currentConfigOf, itemOf, lastItemOf, storedConfigOf };
