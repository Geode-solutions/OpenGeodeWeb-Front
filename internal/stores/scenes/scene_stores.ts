// Third party imports
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { toRaw } from "vue";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import type { SceneId, SceneRecord } from "./types";
import type { DataItem } from "@ogw_internal/database/tables/data";
import { disposeSceneScope } from "./scene_scope";
import { treeviewConfigDb } from "@ogw_internal/database/database";
import { useAppStore } from "@ogw_front/stores/app";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTreeviewStore } from "@ogw_front/stores/treeview";
import { useViewerStore } from "@ogw_front/stores/viewer";

const viewerSchemas = viewer_schemas.opengeodeweb_viewer.viewer;

// Only the data the viewer holds a pipeline for is shown in the scene
async function showInViewer(sceneId: SceneId, dataId: DataId): Promise<void> {
  if (!useDataStore().isRegistered(dataId)) {
    return;
  }
  await useViewerStore().request({
    schema: viewerSchemas.add_to_scene,
    params: { scene_id: sceneId, id: dataId },
  });
  await useHybridViewerStore(sceneId).addItem(dataId);
}

// Lists the data in the scene tree, loading until the scene shows it
async function showItem(sceneId: SceneId, item: DataItem): Promise<void> {
  const treeviewStore = useTreeviewStore(sceneId);
  treeviewStore.addItem(
    item.geode_object_type,
    item.name,
    item.data_id,
    item.geode_id,
    item.viewer_object_type,
  );
  await treeviewStore.untilLoaded(item.data_id, showInViewer(sceneId, item.data_id));
}

// A data added to a scene gets the default style of that scene
async function addToSceneStores(sceneId: SceneId, dataId: DataId): Promise<void> {
  const item = await useDataStore().item(dataId);
  const dataStyleStore = useDataStyleStore(sceneId);
  await dataStyleStore.addDataStyle(dataId, item.geode_object_type);
  await showItem(sceneId, item);
  if (useDataStore().isRegistered(dataId)) {
    await dataStyleStore.applyDefaultStyle(dataId);
  }
}

async function removeFromSceneStores(sceneId: SceneId, dataId: DataId): Promise<void> {
  const treeviewStore = useTreeviewStore(sceneId);
  treeviewStore.removeItem(dataId);
  treeviewStore.closeView(dataId);
  useHybridViewerStore(sceneId).removeItem(dataId);
  if (!useDataStore().isRegistered(dataId)) {
    return;
  }
  await useViewerStore().request({
    schema: viewerSchemas.remove_from_scene,
    params: { scene_id: sceneId, id: dataId },
  });
}

async function deleteFromProject(dataId: DataId): Promise<void> {
  const dataStore = useDataStore();
  await dataStore.deregisterObject(dataId);
  await dataStore.deleteItem(dataId);
}

// A data stays in the project while a scene shows it
async function deleteHiddenFromProject(
  contents: Readonly<Record<SceneId, readonly DataId[]>>,
  dataIds: readonly DataId[],
): Promise<void> {
  const shown = new Set(Object.values(contents).flat());
  await Promise.all(
    dataIds
      .filter((dataId) => !shown.has(dataId))
      .map(async (dataId) => {
        await deleteFromProject(dataId);
      }),
  );
}

// Copies what the source scene shows, its styles, its tree and its camera
async function duplicateSceneStores(
  sourceId: SceneId,
  sceneId: SceneId,
  content: readonly DataId[],
): Promise<void> {
  const dataStore = useDataStore();
  await Promise.all(
    content.map(async (dataId) => {
      await showItem(sceneId, await dataStore.item(dataId));
    }),
  );

  const dataStyleStore = useDataStyleStore(sceneId);
  await dataStyleStore.importStores(useDataStyleStore(sourceId).exportStores());
  await dataStyleStore.applyAllStylesFromState();

  const treeviewStore = useTreeviewStore(sceneId);
  treeviewStore.importStores(useTreeviewStore(sourceId).exportStores());
  treeviewStore.finalizeImportSelection();

  // Applied by the scene's hybrid viewer once it is created
  const hybridViewerStore = useHybridViewerStore(sceneId);
  const { zScale, camera_options } = useHybridViewerStore(sourceId).exportStores();
  hybridViewerStore.zScale = zScale;
  Object.assign(hybridViewerStore.camera_options, structuredClone(toRaw(camera_options)));
}

// The stores of a closed scene are no longer saved in projects, nor its rows in the database
async function disposeSceneStores(sceneId: SceneId): Promise<void> {
  await useDataStyleStore(sceneId).clear();
  await treeviewConfigDb().delete(sceneId);
  const appStore = useAppStore();
  for (const store of [
    useDataStyleStore(sceneId),
    useHybridViewerStore(sceneId),
    useTreeviewStore(sceneId),
  ]) {
    store.$dispose();
    appStore.unregisterStore(store.$id);
  }
  disposeSceneScope(sceneId);
}

async function disposeEverySceneStores(scenes: readonly SceneRecord[]): Promise<void> {
  await Promise.all(
    scenes.map(async (scene) => {
      await disposeSceneStores(scene.id);
    }),
  );
}

export {
  addToSceneStores,
  deleteHiddenFromProject,
  disposeEverySceneStores,
  disposeSceneStores,
  duplicateSceneStores,
  removeFromSceneStores,
};
