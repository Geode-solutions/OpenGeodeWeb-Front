// Local imports
import { type ModelComponentInput, useDataStore } from "@ogw_front/stores/data";

const MODEL_GEODE_ID = "00000000-0000-0000-0000-000000000001";

// Adds point sets one after the other, in the given order
async function addItems(ids: string[]): Promise<void> {
  const [id, ...others] = ids;
  if (id === undefined) {
    return;
  }
  await useDataStore().addItem({
    data_id: id,
    geode_id: id,
    name: id,
    viewer_object_type: "mesh",
    geode_object_type: "PointSet3D",
  });
  await addItems(others);
}

function registeredIds(items: { data_id: string }[]): string[] {
  return items.map((registeredItem) => registeredItem.data_id);
}

// Adds a BRep with one active mesh component of each given type
async function addModel(modelId: string, componentTypes: string[]): Promise<void> {
  const dataStore = useDataStore();
  await dataStore.addItem({
    data_id: modelId,
    geode_id: MODEL_GEODE_ID,
    name: modelId,
    viewer_object_type: "model",
    geode_object_type: "BRep",
  });
  await dataStore.addComponents({
    data_id: modelId,
    geode_id: MODEL_GEODE_ID,
    viewer_object_type: "model",
    geode_object_type: "BRep",
    mesh_components: componentTypes.map((type, index) => ({
      geode_id: `${type}_${index}`,
      name: `${type} ${index}`,
      type,
      viewer_id: index + 1,
      is_active: true,
    })),
    collection_components: [],
  });
}

function component(geode_id: string, type: string, viewer_id: number): ModelComponentInput {
  return { geode_id, name: geode_id, type, viewer_id, is_active: true };
}

export { addItems, addModel, component, registeredIds };
