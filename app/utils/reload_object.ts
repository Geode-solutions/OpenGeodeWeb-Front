// Local imports
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { addToViewer } from "@ogw_internal/stores/viewers/viewer_stores";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";

// The viewers that show at least one of the data, whether imported there or through a content link
function viewersShowing(dataIds: readonly DataId[]): ViewerId[] {
  return Object.entries(useViewersStore().contents)
    .filter(([, content]) => content.some((id) => dataIds.includes(id)))
    .map(([viewerId]) => viewerId);
}

// Reloads the viewer object under the same id with its stored style, after the back rewrote its files:
// The object is registered once, then every viewer showing it gets it back and rebuilds its representation.
async function reloadObject(
  dataId: DataId,
  { rebuildActor = false }: { rebuildActor?: boolean } = {},
): Promise<void> {
  const dataStore = useDataStore();
  const item = await dataStore.item(dataId);
  await dataStore.deregisterObject(dataId);
  await dataStore.registerObject(dataId, item.name ?? dataId);
  await Promise.all(
    viewersShowing([dataId]).map(async (viewerId) => {
      // The deregistration took the object out of every viewer
      await addToViewer(viewerId, dataId);
      const hybridViewerStore = useHybridViewerStore(viewerId);
      // Only when the geometry moved: the local actor is rebuilt from the stored light viewable
      if (rebuildActor) {
        await hybridViewerStore.addItem(dataId);
      }
      await useDataStyleStore(viewerId).applyDefaultStyle(dataId);
      await hybridViewerStore.remoteRender();
    }),
  );
}

export { reloadObject, viewersShowing };
