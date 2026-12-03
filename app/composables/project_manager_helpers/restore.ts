import { INITIAL_VIEWER_ID, type ViewersSnapshot } from "@ogw_internal/stores/viewers/types";
import type { ProjectSnapshot } from "@ogw_front/composables/project_manager_helpers/types";
import { fromLegacyDataId } from "@ogw_front/utils/legacy_data_id";
import { importProjectToViewer } from "@ogw_front/composables/project_manager_helpers/viewer_session";
import { importWorkflowFromSnapshot } from "@ogw_front/utils/import_workflow";
import { oldestCrs } from "@ogw_front/utils/crs";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useCameraManagerStore } from "@ogw_front/stores/camera_manager";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTreeviewStore } from "@ogw_front/stores/treeview";
import { useViewerStore } from "@ogw_front/stores/viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";

type ViewersProject = ProjectSnapshot & { viewers: ViewersSnapshot };

// A project saved with a single viewer opens as viewer_1, showing all its data with the stores of that viewer
function withViewers(snapshot: ProjectSnapshot): ViewersProject {
  if (snapshot.viewers !== undefined) {
    return { ...snapshot, viewers: snapshot.viewers };
  }
  const dataIds = (snapshot.data?.items ?? []).map((item) => fromLegacyDataId(item).data_id);
  return {
    ...snapshot,
    viewers: {
      viewers: [{ id: INITIAL_VIEWER_ID, name: "Viewer 1", view_id: "" }],
      contents: { [INITIAL_VIEWER_ID]: dataIds },
      links: [],
      counter: 1,
    },
    [`treeview-${INITIAL_VIEWER_ID}`]: snapshot.treeview,
    [`hybridViewer-${INITIAL_VIEWER_ID}`]: snapshot.hybridViewer,
    [`dataStyle-${INITIAL_VIEWER_ID}`]: snapshot.dataStyle,
  };
}

function viewerIds(project: ViewersProject): string[] {
  return project.viewers.viewers.map((viewer) => viewer.id);
}

// After every data item is added: on partial data the project CRS would follow them.
// A project saved without a project CRS takes the one of its oldest data, read in the
// Snapshot: the stored items carry the import time as creation date
function restoreCrs(snapshot: ProjectSnapshot): void {
  const crsStore = useCrsStore();
  if (snapshot.crs?.projectCrs === undefined) {
    crsStore.importStores({ projectCrs: oldestCrs(snapshot.data?.items ?? []) });
  } else {
    crsStore.importStores(snapshot.crs);
  }
}

async function restoreData(project: ViewersProject): Promise<void> {
  const dataStore = useDataStore();

  for (const viewerId of viewerIds(project)) {
    useTreeviewStore(viewerId).importStores(project[`treeview-${viewerId}`]);
  }
  if (project.data !== undefined) {
    await dataStore.importStores(project.data);
  }
  await Promise.all(
    viewerIds(project).map(async (viewerId) => {
      await useHybridViewerStore(viewerId).initHybridViewer();
    }),
  );
  await importWorkflowFromSnapshot(project.data?.items ?? []);
}

async function restoreViewerView(project: ViewersProject, viewerId: string): Promise<void> {
  const dataStyleStore = useDataStyleStore(viewerId);
  const hybridViewerStore = useHybridViewerStore(viewerId);
  await hybridViewerStore.importStores(project[`hybridViewer-${viewerId}`]);
  const dataStyle = project[`dataStyle-${viewerId}`];
  if (dataStyle !== undefined) {
    await dataStyleStore.importStores(dataStyle);
  }
  await dataStyleStore.applyAllStylesFromState();
  await hybridViewerStore.applyAllFiltersFromState();
}

async function restoreViews(project: ViewersProject): Promise<void> {
  restoreCrs(project);
  await useBasemapStore().importStores(project.basemap);
  await useCameraManagerStore().importStores(project.cameraManager);
  await Promise.all(
    viewerIds(project).map(async (viewerId) => {
      await restoreViewerView(project, viewerId);
    }),
  );
}

// Loads a project snapshot into the (already reset) viewer and stores: its viewers first, then the stores of
// Each viewer
async function restoreProject(snapshot: ProjectSnapshot): Promise<void> {
  const viewerStore = useViewerStore();
  const viewersStore = useViewersStore();
  const project = withViewers(snapshot);

  viewersStore.isImporting = true;

  await viewersStore.closeEveryViewer();
  await importProjectToViewer(viewerStore.client);
  await viewersStore.importStores(project.viewers);
  await restoreData(project);
  await restoreViews(project);

  for (const viewerId of viewerIds(project)) {
    useTreeviewStore(viewerId).finalizeImportSelection();
  }
  viewersStore.isImporting = false;
}

export { restoreProject };
