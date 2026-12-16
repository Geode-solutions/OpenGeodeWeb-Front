// Local imports
import { type LegacyDataId, fromLegacyDataId } from "@ogw_front/utils/legacy_data_id";
import { type NewDataItem, useDataStore } from "@ogw_front/stores/data";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { isImplicitModelType } from "@ogw_front/utils/implicit_model";
import { isModel } from "@ogw_front/utils/viewer_object_type";
import { useBoundarySurfacesDefaultStyle } from "@ogw_internal/stores/data_style/remote/model/boundary_surfaces";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

// Steps that need the data stored first, and run only for the data the viewer shows
async function registerWhenViewable(item: NewDataItem, added: Promise<unknown>): Promise<unknown> {
  const dataStore = useDataStore();
  await added;
  if (!(await dataStore.fetchIsViewable(item.data_id))) {
    return undefined;
  }
  return dataStore.registerObject(item.data_id, item.name ?? item.data_id);
}

async function addToViewerWhenViewable(
  item: NewDataItem,
  added: Promise<unknown>,
): Promise<unknown> {
  const dataStore = useDataStore();
  await added;
  if (!(await dataStore.fetchIsViewable(item.data_id))) {
    return undefined;
  }
  return useHybridViewerStore().addItem(item.data_id);
}

// The simplified light viewable takes a while: the import does not wait for it.
// It counts as pending from here, so that no wait sees the import over before the refine starts
async function refineWhenShown(item: NewDataItem, shown: Promise<unknown>): Promise<void> {
  const hybridViewerStore = useHybridViewerStore();
  await hybridViewerStore.trackRefine(async () => {
    await shown;
    if (!(await useDataStore().fetchIsViewable(item.data_id))) {
      return;
    }
    await hybridViewerStore.refineItem(item.data_id);
  });
}

async function applyStyleWhenReady(item: NewDataItem, ready: Promise<unknown>): Promise<unknown> {
  await ready;
  if (!(await useDataStore().fetchIsViewable(item.data_id))) {
    return undefined;
  }
  if (isImplicitModelType(item.geode_object_type)) {
    await useDataStyleStore().applyImplicitDefaultStyle(item.data_id, item.geode_object_type);
  }
  await useBoundarySurfacesDefaultStyle()(item.data_id);
  return useDataStyleStore().applyDefaultStyle(item.data_id);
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

// NewDataItem has mutable array fields (mesh_components, collection_components), so it can't
// Satisfy prefer-readonly-parameter-types deeply; left unfixed (same pattern as app/plugins/auto_store_register.ts).
async function importDataItem(item: NewDataItem): Promise<DataId> {
  const dataStore = useDataStore();
  const dataStyleStore = useDataStyleStore();
  const treeviewStore = useTreeviewStore();
  if (item.nb_vertices === 0) {
    const feedbackStore = useFeedbackStore();
    feedbackStore.add_warning(`"${item.geode_object_type}" with name "${item.name}" is empty`);
  }
  const addDataTask = dataStore.addItem(item);
  const registerTask = registerWhenViewable(item, addDataTask);
  const { addDataComponentsTask, addRelationsTask, addPhysicalPropertiesTask } = addModelData(item);
  treeviewStore.addItem(
    item.geode_object_type,
    item.name ?? item.data_id,
    item.data_id,
    item.geode_id,
    item.viewer_object_type,
  );
  const addDataStyleTask = dataStyleStore.addDataStyle(item.data_id, item.geode_object_type);
  const addViewerTask = addToViewerWhenViewable(item, addDataTask);
  const applyStyleTask = applyStyleWhenReady(
    item,
    Promise.all([registerTask, addDataComponentsTask, addRelationsTask, addDataStyleTask]),
  );
  await Promise.all([
    registerTask,
    addDataTask,
    addDataComponentsTask,
    addRelationsTask,
    addPhysicalPropertiesTask,
    addViewerTask,
    applyStyleTask,
  ]);
  // The detail is stored on the component rows: they must exist first
  // A failed detail leaves the bounding box shown; the back store reports the error
  // oxlint-disable-next-line promise/prefer-await-to-then -- fire-and-forget: the import does not wait for the detail.
  refineWhenShown(item, Promise.all([addViewerTask, addDataComponentsTask])).catch(() => undefined);
  return item.data_id;
}

// An item of a project being opened: its data are not new, and the tree keeps the state it was saved with
async function importRestoredItem(
  imported: LegacyDataId<NewDataItem> | NewDataItem,
): Promise<DataId> {
  const item = fromLegacyDataId(imported);
  const dataId = await useTreeviewStore().untilLoaded(item.data_id, importDataItem(item));
  return dataId;
}

// An item from the back-end, which still names its data id `id`: the tree shows where it lands, then marks it as new
async function importItem(imported: LegacyDataId<NewDataItem> | NewDataItem): Promise<DataId> {
  const treeviewStore = useTreeviewStore();
  const item = fromLegacyDataId(imported);
  const dataId = await treeviewStore.whileImporting(async () => {
    treeviewStore.revealImport(item.geode_object_type, item.data_id);
    const importedId = await importRestoredItem(item);
    treeviewStore.markAsNew(importedId);
    return importedId;
  });
  return dataId;
}

export { importItem, importRestoredItem };
