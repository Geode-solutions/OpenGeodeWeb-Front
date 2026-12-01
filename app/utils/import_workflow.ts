// Third party imports
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { consola } from "consola";

// Local imports
import { type NewDataItem, useDataStore } from "@ogw_front/stores/data";
import { type SceneId, useScenesStore } from "@ogw_front/stores/scenes";
import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import type { GeodeObjectTyped } from "@ogw_front/types/identifiers";
import type { LegacyDataId } from "@ogw_front/utils/legacy_data_id";
import { importItem } from "@ogw_front/utils/import_item";
import { reloadObject } from "@ogw_front/utils/reload_object";
import { useBackStore } from "@ogw_front/stores/back";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useProjectCrs } from "@ogw_front/composables/project_crs";

interface FileToImport extends Readonly<GeodeObjectTyped> {
  readonly filename: string;
}

// A single file can hold several objects: every one of them is imported, ids are returned in the response order
async function importFile(
  filename: string,
  geode_object_type: GeodeObjectType,
  sceneId: SceneId,
): Promise<string[]> {
  const backStore = useBackStore();
  const schema = back_schemas.opengeodeweb_back.save_viewable_file;
  const params = { geode_object_type, filename };
  // The conversion can be long: the file shows in the tree meanwhile, then is replaced by its objects
  const response = await useScenesStore().whilePendingImport(
    geode_object_type,
    filename,
    backStore.request({ schema, params }),
  );
  // oxlint-disable-next-line no-unsafe-type-assertion -- this is the trusted API boundary; each back-end response item matches NewDataItem, except for its legacy id.
  const items = response.data as LegacyDataId<NewDataItem>[];
  const dataIds = await Promise.all(
    items.map(async (item) => {
      const dataId = await importItem(item, sceneId);
      return dataId;
    }),
  );
  return dataIds;
}

function isSceneEmpty(sceneId: SceneId): boolean {
  return Object.keys(useHybridViewerStore(sceneId).hybridDb).length === 0;
}

// The scenes that show at least one of the data, whether imported there or through a content link
function scenesShowing(dataIds: readonly string[]): SceneId[] {
  return Object.entries(useScenesStore().contents)
    .filter(([, content]) => content.some((id) => dataIds.includes(id)))
    .map(([id]) => id);
}

async function importFiles(files: readonly FileToImport[], sceneId: SceneId): Promise<string[]> {
  // Files are imported concurrently and the viewer only frames the first actor to arrive, so the camera is reset once everything is loaded
  // Scenes linked on content get the data too: the emptiness is taken for every scene before the import
  const emptyScenes = new Set(
    useScenesStore()
      .scenes.map((scene) => scene.id)
      .filter((id) => isSceneEmpty(id)),
  );
  const chunk_size = 5;
  const chunks: FileToImport[][] = [];
  for (let i = 0; i < files.length; i += chunk_size) {
    chunks.push(files.slice(i, i + chunk_size));
  }

  const results: string[] = [];
  const errors: unknown[] = [];
  async function processChunk(chunkIndex: number): Promise<void> {
    if (chunkIndex >= chunks.length) {
      return;
    }
    const chunk = chunks[chunkIndex] ?? [];
    // A failing file does not prevent the other files from being imported
    const chunk_results = await Promise.allSettled(
      chunk.map(async ({ filename, geode_object_type }) => {
        const dataIds = await importFile(filename, geode_object_type, sceneId);
        return dataIds;
      }),
    );
    for (const result of chunk_results) {
      if (result.status === "fulfilled") {
        results.push(...result.value);
      } else {
        errors.push(result.reason);
      }
    }
    await processChunk(chunkIndex + 1);
  }
  await processChunk(0);
  await Promise.all(
    [...new Set([sceneId, ...scenesShowing(results)])].map(async (id) => {
      const hybridViewerStore = useHybridViewerStore(id);
      if (emptyScenes.has(id) && !isSceneEmpty(id)) {
        hybridViewerStore.resetCamera();
      }
      await hybridViewerStore.remoteRender();
    }),
  );
  if (errors.length > 0) {
    throw new AggregateError(errors, `${errors.length} file(s) could not be imported`);
  }
  return results;
}

// A harmonization failure is only logged: the import outcome does not depend on it
async function harmonize(ids: string[], projectCrs: CRS | undefined): Promise<void> {
  try {
    await useProjectCrs().harmonizeImportedCrs(ids, projectCrs);
  } catch (error) {
    consola.error("CRS harmonization failed:", error);
  }
}

// When a file fails, the workflow throws without returning the imported ids: they are found by difference.
// The project CRS is read before the import, as the project follows the data as they land.
async function importWorkflow(files: readonly FileToImport[], sceneId: SceneId): Promise<string[]> {
  const { projectCrs } = useCrsStore();
  const existingItems = await useDataStore().allItems();
  const existingIds = new Set(existingItems.map((item) => item.data_id));
  try {
    const ids = await importFiles(files, sceneId);
    return ids;
  } finally {
    const items = await useDataStore().allItems();
    const importedIds = items.map((item) => item.data_id).filter((id) => !existingIds.has(id));
    // Conversions can be long: the caller is not kept waiting, the snackbars report the outcome
    void harmonize(importedIds, projectCrs);
  }
}

// The time series only adds attributes to the model, so the viewer object is reloaded.
async function applyTimeSeriesWorkflow(filename: string, dataId: DataId): Promise<string> {
  const backStore = useBackStore();
  await backStore.request({
    schema: back_schemas.opengeodeweb_back.apply_time_series,
    params: { id: dataId, filename },
  });
  await reloadObject(dataId);
  return dataId;
}

export { importFile, importWorkflow, applyTimeSeriesWorkflow };
export { importItem, importWorkflowFromSnapshot } from "@ogw_front/utils/import_item";
export { reloadObject } from "@ogw_front/utils/reload_object";
