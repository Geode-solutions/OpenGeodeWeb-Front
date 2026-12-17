import {
  type AttributeColoring,
  type AttributeColoringStyle,
  attributeSchemas,
  attributeType,
  storeMethod,
  useAttributeColoringStyle,
} from "@ogw_front/composables/attribute_coloring_style";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { BlockIds } from "@geode/opengeodeweb-viewer/schema_types";
import type { ColoringType } from "@ogw_front/types/attribute";
import type { ModelComponentType } from "@ogw_front/types/model";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";

// Components of the same type colored by the same attribute share the store methods, e.g. "modelBlocksRemotePolyhedronAttributeName"
interface ComponentGroup {
  // Component type of the store methods, e.g. "Block"
  type: ModelComponentType;
  activeColoring: ColoringType;
  componentIds: ModelComponentId[];
}

function modelColoring(
  dataStyleStore: object,
  modelId: ModelId,
  { type, activeColoring, componentIds }: ComponentGroup,
): AttributeColoring {
  const methodName = `${type}sRemote${attributeType(activeColoring)}`;
  return {
    // Every component of the coloring shares its style: reading the first one is enough
    read: (property): unknown =>
      storeMethod(dataStyleStore, `model${methodName}${property}`)(modelId, componentIds[0]),
    write: async (property, ...values): Promise<void> => {
      await storeMethod(dataStyleStore, `setModel${methodName}${property}`)(
        modelId,
        componentIds,
        ...values,
      );
    },
    schemas: attributeSchemas("model_component_", activeColoring),
    params: { id: modelId, component_ids: componentIds },
  };
}

// Styles the model components colored by the picked scalar bar
export function useModelAttributeStyle(
  viewerId: ViewerId,
  modelIdRef: Ref<ModelId>,
  componentBlockIdsRef: Ref<BlockIds>,
): AttributeColoringStyle {
  const dataStyleStore = useDataStyleStore(viewerId);
  const dataStore = useDataStore();

  const colorings = shallowRef<AttributeColoring[]>([]);
  const style = useAttributeColoringStyle(viewerId, colorings);

  async function loadColorings(): Promise<void> {
    const modelId = modelIdRef.value;
    const componentBlockIds = componentBlockIdsRef.value;
    const components = await dataStore.getComponentsByBlockIds(modelId, componentBlockIds);
    // A newer pick replaced this one while the components were read
    if (modelId !== modelIdRef.value || componentBlockIds !== componentBlockIdsRef.value) {
      return;
    }
    const groups = new Map<string, ComponentGroup>();
    for (const { type, geode_id } of components) {
      const activeColoring = String(
        storeMethod(dataStyleStore, `model${type}RemoteActiveColoring`)(modelId, geode_id),
      );
      const key = `${type}_${activeColoring}`;
      const group = groups.get(key) ?? { type, activeColoring, componentIds: [] };
      group.componentIds.push(geode_id);
      groups.set(key, group);
    }
    colorings.value = [...groups.values()].map((group) =>
      modelColoring(dataStyleStore, modelId, group),
    );
    await style.loadTimeSteps();
  }

  watch([modelIdRef, componentBlockIdsRef], loadColorings, { immediate: true });
  return style;
}
