// Local imports
import type { ViewerId } from "./types";
import { showItem } from "./viewer_stores";
// Third party imports
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { toRaw } from "vue";
import { useContentHold } from "@ogw_internal/stores/hybrid_viewer/content_hold";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerPreparing } from "@ogw_internal/stores/hybrid_viewer/preparing";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

// Copies what the source viewer shows, its styles and its tree
async function copyViewerContent(
  sourceId: ViewerId,
  viewerId: ViewerId,
  content: readonly DataId[],
): Promise<void> {
  const dataStore = useDataStore();
  try {
    await Promise.all(
      content.map(async (dataId) => {
        await showItem(viewerId, await dataStore.item(dataId));
      }),
    );
  } finally {
    useContentHold(viewerId).release();
  }

  const dataStyleStore = useDataStyleStore(viewerId);
  await dataStyleStore.importStores(useDataStyleStore(sourceId).exportStores());
  await dataStyleStore.applyAllStylesFromState();

  const treeviewStore = useTreeviewStore(viewerId);
  treeviewStore.importStores(useTreeviewStore(sourceId).exportStores());
  treeviewStore.finalizeImportSelection();
}

// The new viewer is hidden until it shows the data with their styles
async function duplicateViewerStores(
  sourceId: ViewerId,
  viewerId: ViewerId,
  content: readonly DataId[],
): Promise<void> {
  await useHybridViewerPreparing(viewerId).prepareWhile(async () => {
    await copyViewerContent(sourceId, viewerId, content);
  });
}

// Applied by the hybrid viewer of the viewer when it is created: copied before the viewer is shown, as its viewer
// Reads them as soon as it mounts. The tools are only copied: the viewer applies them once it holds the content
function copyViewerView(sourceId: ViewerId, viewerId: ViewerId): void {
  const hybridViewerStore = useHybridViewerStore(viewerId);
  const { zScale, camera_options, filters } = useHybridViewerStore(sourceId).exportStores();
  hybridViewerStore.zScale = zScale;
  Object.assign(hybridViewerStore.camera_options, structuredClone(toRaw(camera_options)));
  hybridViewerStore.importFilters(filters);
  useContentHold(viewerId).hold();
}

export { copyViewerView, duplicateViewerStores };
