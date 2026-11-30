// Third party imports
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { consola } from "consola";

// Local imports
import { type LegacyDataId, fromLegacyDataId } from "@ogw_front/utils/legacy_data_id";
import { type NewDataItem, useDataStore } from "@ogw_front/stores/data";
import type { SceneId } from "@ogw_internal/stores/scenes/types";
import { isModel } from "@ogw_front/utils/viewer_object_type";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useScenesStore } from "@ogw_front/stores/scenes";

// Steps that need the data stored first, and run only for the data the viewer shows
async function registerWhenViewable(item: NewDataItem, added: Promise<unknown>): Promise<unknown> {
  const dataStore = useDataStore();
  await added;
  if (!(await dataStore.fetchIsViewable(item.data_id))) {
    return undefined;
  }
  return dataStore.registerObject(item.data_id, item.name ?? item.data_id);
}

// Nothing waits for the relations and the physical properties of a model but the end of its import
async function addModelDetails(item: NewDataItem): Promise<unknown> {
  const dataStore = useDataStore();
  const details = await Promise.all([
    dataStore.addComponentRelations(item),
    // Read from the back for a restored project too: its snapshot does not hold them
    dataStore.addPhysicalProperties(item.data_id),
  ]);
  return details;
}

// The data is stored and registered in the viewer once, whichever scenes show it: the scenes then add it, with
// The model components their style needs
// NewDataItem has mutable array fields (mesh_components, collection_components), so it can't
// Satisfy prefer-readonly-parameter-types deeply; left unfixed (same pattern as app/plugins/auto_store_register.ts).
async function importDataItem(item: NewDataItem, sceneIds: readonly SceneId[]): Promise<string> {
  const dataStore = useDataStore();
  const scenesStore = useScenesStore();
  if (item.nb_vertices === 0) {
    const feedbackStore = useFeedbackStore();
    feedbackStore.add_warning(`"${item.geode_object_type}" with name "${item.name}" is empty`);
  }
  const addDataTask = dataStore.addItem(item);
  const registerTask = registerWhenViewable(item, addDataTask);
  let addDataComponentsTask: Promise<unknown> = Promise.resolve(undefined);
  let addModelDetailsTask: Promise<unknown> = Promise.resolve(undefined);
  if (isModel(item)) {
    addDataComponentsTask = dataStore.addComponents(item);
    addModelDetailsTask = addModelDetails(item);
  }
  await Promise.all([addDataTask, registerTask, addDataComponentsTask]);
  await Promise.all([
    addModelDetailsTask,
    ...sceneIds.map(async (sceneId) => {
      await scenesStore.addData(sceneId, item.data_id);
    }),
  ]);
  return item.data_id;
}

// Every item comes through here: from the back-end, which still names its data id `id`, or from a project
async function importItemToScenes(
  imported: LegacyDataId<NewDataItem> | NewDataItem,
  sceneIds: readonly SceneId[],
): Promise<string> {
  const dataId = await importDataItem(fromLegacyDataId(imported), sceneIds);
  return dataId;
}

// An imported data is new: it shows in the scene, and in the scenes linked to it on content
async function importItem(
  imported: LegacyDataId<NewDataItem> | NewDataItem,
  sceneId: SceneId,
): Promise<string> {
  const dataId = await importItemToScenes(imported, [sceneId]);
  return dataId;
}

// The scenes that show a data, from the contents of a project
function scenesShowing(
  contents: Readonly<Record<SceneId, readonly DataId[]>>,
  dataId: DataId,
): SceneId[] {
  return Object.keys(contents).filter((sceneId) => (contents[sceneId] ?? []).includes(dataId));
}

// Each data is registered once, then added to the scenes that show it in the project
// NewDataItem has mutable array fields (mesh_components, collection_components), so a readonly array of it can't satisfy prefer-readonly-parameter-types deeply; left unfixed (same pattern as app/plugins/auto_store_register.ts).
async function importWorkflowFromSnapshot(
  items: readonly (LegacyDataId<NewDataItem> | NewDataItem)[],
  contents: Readonly<Record<SceneId, readonly DataId[]>>,
): Promise<string[]> {
  consola.debug("[importWorkflowFromSnapshot] start", { count: items?.length });
  const chunk_size = 5;
  const chunks: (LegacyDataId<NewDataItem> | NewDataItem)[][] = [];
  for (let i = 0; i < items.length; i += chunk_size) {
    chunks.push(items.slice(i, i + chunk_size));
  }
  const ids: string[] = [];
  async function processChunk(chunkIndex: number): Promise<void> {
    if (chunkIndex >= chunks.length) {
      return;
    }
    const chunk = chunks[chunkIndex] ?? [];
    const chunk_ids = await Promise.all(
      chunk.map(async (item) => {
        const { data_id } = fromLegacyDataId(item);
        const dataId = await importItemToScenes(item, scenesShowing(contents, data_id));
        return dataId;
      }),
    );
    ids.push(...chunk_ids);
    await processChunk(chunkIndex + 1);
  }
  await processChunk(0);
  await Promise.all(
    Object.keys(contents).map(async (sceneId) => {
      await useHybridViewerStore(sceneId).remoteRender();
    }),
  );
  consola.debug("[importWorkflowFromSnapshot] done", {
    ids,
  });
  return ids;
}

export { importItem, importWorkflowFromSnapshot };
