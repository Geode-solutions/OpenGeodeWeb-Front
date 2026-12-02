import { INITIAL_VIEWER_ID, type ViewersSnapshot } from "@ogw_internal/stores/scenes/types";
import type { ProjectSnapshot } from "@ogw_front/composables/project_manager_helpers/types";
import { fromLegacyDataId } from "@ogw_front/utils/legacy_data_id";
import { importProjectToViewer } from "@ogw_front/composables/project_manager_helpers/viewer_session";
import { importWorkflowFromSnapshot } from "@ogw_front/utils/import_workflow";
import { oldestCrs } from "@ogw_front/utils/crs";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useScenesStore } from "@ogw_front/stores/scenes";
import { useTreeviewStore } from "@ogw_front/stores/treeview";
import { useViewerStore } from "@ogw_front/stores/viewer";

type ScenesProject = ProjectSnapshot & { scenes: ViewersSnapshot };

// A project saved with a single scene opens as viewer_1, showing all its data with the stores of that scene
function withScenes(snapshot: ProjectSnapshot): ScenesProject {
  if (snapshot.scenes !== undefined) {
    return { ...snapshot, scenes: snapshot.scenes };
  }
  const dataIds = (snapshot.data?.items ?? []).map((item) => fromLegacyDataId(item).data_id);
  return {
    ...snapshot,
    scenes: {
      scenes: [{ id: INITIAL_VIEWER_ID, name: "Scene 1", view_id: "" }],
      contents: { [INITIAL_VIEWER_ID]: dataIds },
      links: [],
      lastUsedViewerId: INITIAL_VIEWER_ID,
      counter: 1,
    },
    [`treeview-${INITIAL_VIEWER_ID}`]: snapshot.treeview,
    [`hybridViewer-${INITIAL_VIEWER_ID}`]: snapshot.hybridViewer,
    [`dataStyle-${INITIAL_VIEWER_ID}`]: snapshot.dataStyle,
  };
}

function viewerIds(project: ScenesProject): string[] {
  return project.scenes.scenes.map((scene) => scene.id);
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

async function restoreData(project: ScenesProject): Promise<void> {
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
  await importWorkflowFromSnapshot(project.data?.items ?? [], project.scenes.contents);
}

async function restoreSceneView(project: ScenesProject, viewerId: string): Promise<void> {
  const dataStyleStore = useDataStyleStore(viewerId);
  await useHybridViewerStore(viewerId).importStores(project[`hybridViewer-${viewerId}`]);
  const dataStyle = project[`dataStyle-${viewerId}`];
  if (dataStyle !== undefined) {
    await dataStyleStore.importStores(dataStyle);
  }
  await dataStyleStore.applyAllStylesFromState();
}

async function restoreViews(project: ScenesProject): Promise<void> {
  restoreCrs(project);
  await useBasemapStore().importStores(project.basemap);
  await Promise.all(
    viewerIds(project).map(async (viewerId) => {
      await restoreSceneView(project, viewerId);
    }),
  );
}

// Loads a project snapshot into the (already reset) viewer and stores: its scenes first, then the stores of
// Each scene
async function restoreProject(snapshot: ProjectSnapshot): Promise<void> {
  const viewerStore = useViewerStore();
  const scenesStore = useScenesStore();
  const project = withScenes(snapshot);

  scenesStore.isImporting = true;

  await importProjectToViewer(viewerStore.client);
  await scenesStore.importStores(project.scenes);
  await restoreData(project);
  await restoreViews(project);

  for (const viewerId of viewerIds(project)) {
    useTreeviewStore(viewerId).finalizeImportSelection();
  }
  scenesStore.isImporting = false;
}

export { restoreProject };
