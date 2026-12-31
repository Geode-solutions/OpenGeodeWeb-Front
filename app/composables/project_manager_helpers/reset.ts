import { releaseViewerDatabase } from "@ogw_front/composables/project_manager_helpers/viewer_session";
import { useAppStore } from "@ogw_front/stores/app";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useCameraManagerStore } from "@ogw_front/stores/camera_manager";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDataStore } from "@ogw_front/stores/data";
import { useViewerStore } from "@ogw_front/stores/viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";

// Empties the viewer and every store, ready to receive an imported project: viewer_1 alone is left, empty.
async function resetProject(): Promise<void> {
  const viewerStore = useViewerStore();
  const dataStore = useDataStore();
  const crsStore = useCrsStore();
  const basemapStore = useBasemapStore();
  const appStore = useAppStore();

  await viewerStore.ws_connect();

  await releaseViewerDatabase(viewerStore.client);
  // Before the new viewer opens: it would look at the map of the previous project
  crsStore.chosenArea = undefined;
  await useViewersStore().resetViewers();

  await dataStore.clear();
  crsStore.reset();
  basemapStore.reset();
  await appStore.clearExtensionStores();
  appStore.setSavedExtensions({});
  await useCameraManagerStore().reset();
}

export { resetProject };
