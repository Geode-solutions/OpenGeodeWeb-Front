import type { AttributeItem, AttributeName } from "@geode/opengeodeweb-viewer/schema_types";
import type { ComponentAttributeConfig, ComponentIds } from "./types";
import type { AttributeStoredConfig } from "@ogw_internal/stores/data_style/remote/attribute_types";
import type { ModelId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";

interface ComponentAttributeMutations {
  mutateStyle: (modelId: ModelId, componentIds: ComponentIds, values: StyleValues) => Promise<void>;
  mutateStoredConfig: (
    modelId: ModelId,
    componentIds: ComponentIds,
    attribute: { name: AttributeName | undefined; item: AttributeItem },
    config: Partial<AttributeStoredConfig>,
  ) => Promise<void>;
}

// Stores the attribute coloring of components
export function useRemoteComponentAttributeMutations({
  element,
  mutateColoring,
  mutateTypeColoring,
  typeComponentIds,
}: ComponentAttributeConfig): ComponentAttributeMutations {
  // The type style is updated too when every component of the type is targeted
  async function mutateStyle(
    modelId: ModelId,
    componentIds: ComponentIds,
    values: StyleValues,
  ): Promise<void> {
    const tasks = [mutateColoring(modelId, componentIds, { [element]: values })];
    const totalIds = await typeComponentIds(modelId);
    if (componentIds.length === totalIds.length) {
      tasks.push(mutateTypeColoring(modelId, { [element]: values }));
    }
    await Promise.all(tasks);
  }

  // The config is stored for the item of the attribute, which becomes its last item shown
  async function mutateStoredConfig(
    modelId: ModelId,
    componentIds: ComponentIds,
    { name, item }: { name: AttributeName | undefined; item: AttributeItem },
    config: Partial<AttributeStoredConfig>,
  ): Promise<void> {
    if (name === undefined) {
      return;
    }
    await mutateStyle(modelId, componentIds, {
      storedConfigs: { [name]: { lastItem: item, [item]: config } },
    });
  }

  return { mutateStyle, mutateStoredConfig };
}
