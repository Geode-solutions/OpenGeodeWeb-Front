// Local imports
import { type DataItem, type ModelComponentInput, useDataStore } from "@ogw_front/stores/data";

// Replaces the data store's live items: the testing pinia makes its getters writable,
// And every reader (crs, basemap, components) follows as it would a database change
function setDataItems(items: readonly Partial<DataItem>[]): void {
  const dataStore: { items: unknown } = useDataStore();
  dataStore.items = items;
}

async function addItems(ids: string[]): Promise<void> {
  const dataStore = useDataStore();
  for (const id of ids) {
    // oxlint-disable-next-line no-await-in-loop
    await dataStore.addItem({
      data_id: id,
      geode_id: id,
      name: id,
      viewer_object_type: "mesh",
      geode_object_type: "PointSet3D",
    });
  }
}

function registeredIds(items: { data_id: string }[]): string[] {
  return items.map((registeredItem) => registeredItem.data_id);
}

function component(geodeId: string, type: string, viewerId: number): ModelComponentInput {
  return { geode_id: geodeId, name: geodeId, type, viewer_id: viewerId, is_active: true };
}

export { addItems, component, registeredIds, setDataItems };
