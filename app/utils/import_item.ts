// Local imports
import { type LegacyDataId, fromLegacyDataId } from "@ogw_front/utils/legacy_data_id";
import { type NewDataItem, useDataStore } from "@ogw_front/stores/data";
import { isEmptyScene, shareCameraOnMap } from "@ogw_front/utils/import_camera";
// Third party imports
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { consola } from "consola";
import { isModel } from "@ogw_front/utils/viewer_object_type";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";

// Steps that need the data stored first, and run only for the data the viewer shows
async function registerWhenViewable(item: NewDataItem, added: Promise<unknown>): Promise<unknown> {
  const dataStore = useDataStore();
  await added;
  if (!(await dataStore.fetchIsViewable(item.data_id))) {
    return undefined;
  }
  return dataStore.registerObject(item.data_id, item.name ?? item.data_id);
}

interface ModelDataTasks {
  addDataComponentsTask: Promise<unknown>;
  // The default style reads the ModelBoundary items from the relations
  addRelationsTask: Promise<unknown>;
  // Nothing waits for the physical properties of a model but the end of its import
  addPhysicalPropertiesTask: Promise<unknown>;
}

// NewDataItem has mutable array fields (mesh_components, collection_components), so it can't
// Satisfy prefer-readonly-parameter-types deeply; left unfixed (same pattern as app/plugins/auto_store_register.ts).
function addModelData(item: NewDataItem): ModelDataTasks {
  if (!isModel(item)) {
    const done = Promise.resolve(undefined);
    return { addDataComponentsTask: done, addRelationsTask: done, addPhysicalPropertiesTask: done };
  }
  const dataStore = useDataStore();
  return {
    addDataComponentsTask: dataStore.addComponents(item),
    addRelationsTask: dataStore.addComponentRelations(item),
    // Read from the back for a restored project too: its snapshot does not hold them
    addPhysicalPropertiesTask: dataStore.addPhysicalProperties(item.data_id),
  };
}

// Waits for the task, failed or not
async function settled(task: Promise<unknown>): Promise<void> {
  try {
    await task;
  } catch {
    // Raised by the caller, which awaits the task again
  }
}

// The data is stored and registered in the viewer once: every viewer then adds it, with
// The model components their style needs
// NewDataItem has mutable array fields (mesh_components, collection_components), so it can't
// Satisfy prefer-readonly-parameter-types deeply; left unfixed (same pattern as app/plugins/auto_store_register.ts).
async function loadDataItem(item: NewDataItem): Promise<DataId> {
  const dataStore = useDataStore();
  const viewersStore = useViewersStore();
  if (item.nb_vertices === 0) {
    const feedbackStore = useFeedbackStore();
    feedbackStore.add_warning(`"${item.geode_object_type}" with name "${item.name}" is empty`);
  }
  const addDataTask = dataStore.addItem(item);
  const registerTask = registerWhenViewable(item, addDataTask);
  const { addDataComponentsTask, addRelationsTask, addPhysicalPropertiesTask } = addModelData(item);
  // The default style the viewers apply reads the ModelBoundary items from the relations. A failed relations
  // Request still shows the data, without that style: its error is raised once the data is shown
  await Promise.all([addDataTask, registerTask, addDataComponentsTask, settled(addRelationsTask)]);
  await Promise.all([
    addPhysicalPropertiesTask,
    addRelationsTask,
    viewersStore.addData(item.data_id),
  ]);
  return item.data_id;
}

// The back-end still names the data id of an item `id`. The trees show where the data lands, then mark it as new
async function importItem(imported: LegacyDataId<NewDataItem> | NewDataItem): Promise<DataId> {
  const item = fromLegacyDataId(imported);
  const viewersStore = useViewersStore();
  const dataId = await viewersStore.whileImporting(async () => {
    viewersStore.revealData(item.geode_object_type, item.data_id);
    const emptyViewers = viewersStore.viewerIdList.filter((viewerId) => isEmptyScene(viewerId));
    const importedId = await loadDataItem(item);
    shareCameraOnMap(emptyViewers);
    viewersStore.markAsNew(importedId);
    return importedId;
  });
  return dataId;
}

// The imports in progress, by the data they import
const pendingImports = new Map<DataId, Promise<DataId>>();

async function importIfMissing(item: NewDataItem): Promise<DataId> {
  const stored = await useDataStore()
    .item(item.data_id)
    .catch(() => undefined);
  if (stored !== undefined) {
    return item.data_id;
  }
  const dataId = await importItem(item);
  return dataId;
}

// The tool that asks for a data and the back event of its creation both receive it: the first one imports it, the
// Other waits for that import
async function importOnce(imported: LegacyDataId<NewDataItem> | NewDataItem): Promise<DataId> {
  const item = fromLegacyDataId(imported);
  const pending = pendingImports.get(item.data_id);
  if (pending !== undefined) {
    return pending;
  }
  const started = importIfMissing(item);
  pendingImports.set(item.data_id, started);
  try {
    return await started;
  } finally {
    pendingImports.delete(item.data_id);
  }
}

// Each data is registered once, then added to every viewer of the project.
// It is loaded without importItem: the data of a project are not new, and the trees keep their saved state.
// NewDataItem has mutable array fields (mesh_components, collection_components), so a readonly array of it can't satisfy prefer-readonly-parameter-types deeply; left unfixed (same pattern as app/plugins/auto_store_register.ts).
async function importWorkflowFromSnapshot(items: readonly NewDataItem[]): Promise<DataId[]> {
  consola.debug("[importWorkflowFromSnapshot] start", { count: items?.length });
  const chunk_size = 5;
  const chunks: NewDataItem[][] = [];
  for (let i = 0; i < items.length; i += chunk_size) {
    chunks.push(items.slice(i, i + chunk_size));
  }
  const ids: DataId[] = [];
  async function processChunk(chunkIndex: number): Promise<void> {
    if (chunkIndex >= chunks.length) {
      return;
    }
    const chunk = chunks[chunkIndex] ?? [];
    const chunk_ids = await Promise.all(
      chunk.map(async (item) => {
        const dataId = await loadDataItem(fromLegacyDataId(item));
        return dataId;
      }),
    );
    ids.push(...chunk_ids);
    await processChunk(chunkIndex + 1);
  }
  await processChunk(0);
  await Promise.all(
    useViewersStore().viewerIdList.map(async (id) => {
      await useHybridViewerStore(id).remoteRender();
    }),
  );
  consola.debug("[importWorkflowFromSnapshot] done", {
    ids,
  });
  return ids;
}

export { importItem, importOnce, importWorkflowFromSnapshot };
