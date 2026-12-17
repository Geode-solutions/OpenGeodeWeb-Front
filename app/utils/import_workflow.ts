// Local imports
import type { FileName, FileToImport } from "@ogw_front/types/files";
import { type NewDataItem, useDataStore } from "@ogw_front/stores/data";
import { type ViewerId, useViewersStore } from "@ogw_front/stores/viewers";
import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import type { LegacyDataId } from "@ogw_front/utils/legacy_data_id";
// Third party imports
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { consola } from "consola";
import { importItem } from "@ogw_front/utils/import_item";
import { useBackStore } from "@ogw_front/stores/back";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useProjectCrs } from "@ogw_front/composables/project_crs";

// A chunk of the files imported together, by its index
type ChunkIndex = number;

// A single file can hold several objects: every one of them is imported, ids are returned in the response order
async function importFileObjects(
  filename: FileName,
  geode_object_type: GeodeObjectType,
): Promise<DataId[]> {
  const backStore = useBackStore();
  const schema = back_schemas.opengeodeweb_back.save_viewable_file;
  const params = { geode_object_type, filename };
  // The conversion can be long: the file shows in the tree meanwhile, then is replaced by its objects
  const response = await useViewersStore().whilePendingImport(
    geode_object_type,
    filename,
    backStore.request({ schema, params }),
  );
  // oxlint-disable-next-line no-unsafe-type-assertion -- this is the trusted API boundary; each back-end response item matches NewDataItem, except for its legacy id.
  const items = response.data as LegacyDataId<NewDataItem>[];
  const dataIds = await Promise.all(
    items.map(async (item) => {
      const dataId = await importItem(item);
      return dataId;
    }),
  );
  return dataIds;
}

async function importFile(
  filename: FileName,
  geode_object_type: GeodeObjectType,
): Promise<DataId[]> {
  const dataIds = await useViewersStore().whileImporting(async () => {
    const ids = await importFileObjects(filename, geode_object_type);
    return ids;
  });
  return dataIds;
}

function isViewerEmpty(viewerId: ViewerId): boolean {
  return Object.keys(useHybridViewerStore(viewerId).hybridDb).length === 0;
}

async function importFiles(files: readonly FileToImport[]): Promise<DataId[]> {
  // Files are imported concurrently and the viewer only frames the first actor to arrive, so the camera is reset once everything is loaded
  // Every viewer gets the data: the emptiness is taken for every viewer before the import
  const emptyViewers = new Set(useViewersStore().viewerIdList.filter((id) => isViewerEmpty(id)));
  const chunk_size = 5;
  const chunks: FileToImport[][] = [];
  for (let i = 0; i < files.length; i += chunk_size) {
    chunks.push(files.slice(i, i + chunk_size));
  }

  const results: DataId[] = [];
  const errors: unknown[] = [];
  async function processChunk(chunkIndex: ChunkIndex): Promise<void> {
    if (chunkIndex >= chunks.length) {
      return;
    }
    const chunk = chunks[chunkIndex] ?? [];
    // A failing file does not prevent the other files from being imported
    const chunk_results = await Promise.allSettled(
      chunk.map(async ({ filename, geode_object_type }) => {
        const dataIds = await importFile(filename, geode_object_type);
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
    useViewersStore().viewerIdList.map(async (id) => {
      const hybridViewerStore = useHybridViewerStore(id);
      if (emptyViewers.has(id) && !isViewerEmpty(id)) {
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
async function harmonizeCrs(ids: DataId[], projectCrs: CRS | undefined): Promise<void> {
  try {
    await useProjectCrs().harmonizeImportedCrs(ids, projectCrs);
  } catch (error) {
    consola.error("CRS harmonization failed:", error);
  }
}

// When a file fails, the workflow throws without returning the imported ids: they are found by difference.
// The project CRS is read before the import, as the project follows the data as they land.
async function importWorkflow(files: readonly FileToImport[]): Promise<DataId[]> {
  const { projectCrs } = useCrsStore();
  const existingItems = await useDataStore().allItems();
  const existingIds = new Set(existingItems.map((item) => item.data_id));
  try {
    // The files of a workflow are one import, all its chunks included
    const ids = await useViewersStore().whileImporting(async () => {
      const importedIds = await importFiles(files);
      return importedIds;
    });
    return ids;
  } finally {
    const items = await useDataStore().allItems();
    const importedIds = items.map((item) => item.data_id).filter((id) => !existingIds.has(id));
    // Conversions can be long: the caller is not kept waiting, the snackbars report the outcome
    void harmonizeCrs(importedIds, projectCrs);
  }
}

export { harmonizeCrs, importFile, importWorkflow };
export { importItem, importOnce, importWorkflowFromSnapshot } from "@ogw_front/utils/import_item";
