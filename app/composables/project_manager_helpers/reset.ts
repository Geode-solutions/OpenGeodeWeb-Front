import { releaseViewerDatabase } from "@ogw_front/composables/project_manager_helpers/viewer_session";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDataStore } from "@ogw_front/stores/data";
import { useScenesStore } from "@ogw_front/stores/scenes";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Empties the viewer and every store, ready to receive an imported project: viewer_1 alone is left, empty.
async function resetProject(): Promise<void> {
  const viewerStore = useViewerStore();
  const dataStore = useDataStore();
  const crsStore = useCrsStore();
  const basemapStore = useBasemapStore();

  await viewerStore.ws_connect();

  await releaseViewerDatabase(viewerStore.client);
  await useScenesStore().resetScenes();

  await dataStore.clear();
  crsStore.reset();
  basemapStore.reset();
}

export { resetProject };
