import type {
  AttributeState,
  AttributeStoredConfig,
} from "@ogw_internal/stores/data_style/remote/attribute_types";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { ElementStyleMutation } from "./types";
import type { NonEmptyArray } from "@ogw_front/utils/arrays";
import type { useRemoteElementStyleGetters } from "./getters";

interface ElementAttributeMutations {
  mutateVertexAttribute: (
    modelId: ModelId,
    componentIds: ModelComponentId[],
    values: AttributeState,
  ) => Promise<void>;
  mutateStoredConfig: (
    modelId: ModelId,
    componentIds: NonEmptyArray<ModelComponentId>,
    config: Partial<AttributeStoredConfig>,
  ) => Promise<void>;
}

// Stores the vertex attribute coloring of components
export function useRemoteElementAttributeMutations(
  getters: ReturnType<typeof useRemoteElementStyleGetters>,
  mutateElement: ElementStyleMutation,
): ElementAttributeMutations {
  async function mutateVertexAttribute(
    modelId: ModelId,
    componentIds: ModelComponentId[],
    values: AttributeState,
  ): Promise<void> {
    await mutateElement(modelId, componentIds, { coloring: { vertex: values } });
  }

  // The config is stored for the current attribute and item
  async function mutateStoredConfig(
    modelId: ModelId,
    componentIds: NonEmptyArray<ModelComponentId>,
    config: Partial<AttributeStoredConfig>,
  ): Promise<void> {
    const name = getters.vertexAttributeName(modelId, componentIds[0]);
    const item = getters.vertexAttributeItem(modelId, componentIds[0]);
    const itemConfigs = { lastItem: item, [item]: config };
    // oxlint-disable-next-line no-unsafe-type-assertion -- partial stored config is merged into the existing one.
    const storedConfigs = { [name ?? ""]: itemConfigs } as AttributeState["storedConfigs"];
    await mutateVertexAttribute(modelId, componentIds, { storedConfigs });
  }

  return { mutateVertexAttribute, mutateStoredConfig };
}
