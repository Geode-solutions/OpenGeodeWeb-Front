// Local imports
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { SceneId } from "@ogw_internal/stores/scenes/types";
import { addToViewerScene } from "@ogw_internal/stores/scenes/scene_stores";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useScenesStore } from "@ogw_front/stores/scenes";

// The scenes that show at least one of the data, whether imported there or through a content link
function scenesShowing(dataIds: readonly DataId[]): SceneId[] {
  return Object.entries(useScenesStore().contents)
    .filter(([, content]) => content.some((id) => dataIds.includes(id)))
    .map(([sceneId]) => sceneId);
}

// Reloads the viewer object under the same id with its stored style, after the back rewrote its files:
// The object is registered once, then every scene showing it gets it back and rebuilds its representation.
async function reloadObject(
  dataId: DataId,
  { rebuildActor = false }: { rebuildActor?: boolean } = {},
): Promise<void> {
  const dataStore = useDataStore();
  const item = await dataStore.item(dataId);
  await dataStore.deregisterObject(dataId);
  await dataStore.registerObject(dataId, item.name ?? dataId);
  await Promise.all(
    scenesShowing([dataId]).map(async (sceneId) => {
      // The deregistration took the object out of every scene
      await addToViewerScene(sceneId, dataId);
      const hybridViewerStore = useHybridViewerStore(sceneId);
      // Only when the geometry moved: the local actor is rebuilt from the stored light viewable
      if (rebuildActor) {
        await hybridViewerStore.addItem(dataId);
      }
      await useDataStyleStore(sceneId).applyDefaultStyle(dataId);
      await hybridViewerStore.remoteRender();
    }),
  );
}

export { reloadObject, scenesShowing };
