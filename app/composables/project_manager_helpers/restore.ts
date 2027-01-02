import {
  CORE_STORE_IDS,
  type CheckedStores,
} from "@ogw_front/composables/project_manager_helpers/types";
import {
  type ViewersProject,
  finalizeTreeviews,
  initHybridViewers,
  restoreTreeviews,
  restoreViewerViews,
  viewerStoreIds,
} from "@ogw_front/composables/project_manager_helpers/restore_viewers";
import type { CheckedProject } from "@ogw_front/utils/project_file/types";
import { SINGLE_VIEWER } from "@ogw_internal/stores/viewers/types";
import type { StoreId } from "@ogw_front/types/identifiers";
import { importProjectToViewer } from "@ogw_front/composables/project_manager_helpers/viewer_session";
import { importWorkflowFromSnapshot } from "@ogw_front/utils/import_workflow";
import { useAppStore } from "@ogw_front/stores/app";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useCameraManagerStore } from "@ogw_front/stores/camera_manager";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDataStore } from "@ogw_front/stores/data";
import { useTopographyStore } from "@ogw_front/stores/topography";
import { useViewerStore } from "@ogw_front/stores/viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";

async function restoreData(project: ViewersProject): Promise<void> {
  // The maps follow the data as they come: they must know which ones do not count in their area
  useTopographyStore().importAddedIds(project.topography);
  restoreTreeviews(project);
  if (project.data !== undefined) {
    await useDataStore().importStores(project.data);
  }
  await initHybridViewers(project);
  await importWorkflowFromSnapshot(project.data?.items ?? []);
}

async function restoreViews(project: ViewersProject): Promise<void> {
  // After every data item is added: on partial data the project CRS would follow them
  useCrsStore().importStores(project.crs ?? {});
  useTopographyStore().importStores(project.topography);
  await useBasemapStore().importStores(project.basemap);
  await useCameraManagerStore().importStores(project.cameraManager);
  await restoreViewerViews(project);
}

// CheckProject upgraded each state to the version its store reads
function isChecked(stores: Record<StoreId, unknown>): stores is CheckedStores {
  return typeof stores === "object";
}

// Loads a checked project into the (already reset) viewer and stores: its viewers first, then the stores of each
// Viewer, then the other stores and those of the extensions
async function restoreProject({
  stores,
  extensions,
}: Pick<CheckedProject, "extensions" | "stores">): Promise<void> {
  const viewersStore = useViewersStore();
  const appStore = useAppStore();
  if (!isChecked(stores)) {
    return;
  }
  // A project without its viewers still opens, in a single one
  const project = { ...stores, viewers: stores.viewers ?? SINGLE_VIEWER };

  await viewersStore.closeEveryViewer();
  await importProjectToViewer(useViewerStore().client);
  await viewersStore.importStores(project.viewers);
  await restoreData(project);
  await restoreViews(project);
  // The stores restored above are left out: importing them twice would reset them
  await appStore.importStores(stores, [...CORE_STORE_IDS, ...viewerStoreIds(project)]);
  await appStore.importExtensionStores(extensions);

  finalizeTreeviews(project);
}

export { restoreProject };
