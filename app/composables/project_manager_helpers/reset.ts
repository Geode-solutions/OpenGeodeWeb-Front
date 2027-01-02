import { ignorePendingChoice } from "@ogw_front/composables/choose_location";
import { releaseViewerDatabase } from "@ogw_front/composables/project_manager_helpers/viewer_session";
import { reportError } from "@ogw_internal/utils/error_feedback";
import { useAppStore } from "@ogw_front/stores/app";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useCameraManagerStore } from "@ogw_front/stores/camera_manager";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDataStore } from "@ogw_front/stores/data";
import { useOnlineGroupStore } from "@ogw_front/stores/online_group";
import { useTopographyStore } from "@ogw_front/stores/topography";
import { useViewerStore } from "@ogw_front/stores/viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";

function resetOnlineData(): void {
  useBasemapStore().reset();
  useTopographyStore().reset();
  useOnlineGroupStore().forget();
}

// Empties the viewer and every store, ready to receive an imported project: viewer_1 alone is left, empty.
async function resetProject(): Promise<void> {
  const viewerStore = useViewerStore();
  const dataStore = useDataStore();
  const crsStore = useCrsStore();
  const appStore = useAppStore();
  const viewersStore = useViewersStore();

  await viewerStore.ws_connect();

  // First: a viewer still open would ask for the data released
  try {
    await viewersStore.closeEveryViewer();
  } catch (error) {
    // They are no longer listed: the project is left all the same
    reportError("closing of the viewers", error);
  }
  await releaseViewerDatabase(viewerStore.client);
  // Before the new viewer opens: it would look at the map of the previous project
  ignorePendingChoice();
  crsStore.chosenArea = undefined;
  // Without its area, the basemap is rebuilt: its map already left the viewer, nothing is to discard
  resetOnlineData();
  await viewersStore.resetViewers();

  await dataStore.clear();
  crsStore.reset();
  // Again: a build started while the data were being cleared belongs to the previous project
  resetOnlineData();
  await appStore.clearExtensionStores();
  appStore.setSavedExtensions({});
  await useCameraManagerStore().reset();
}

export { resetProject };
