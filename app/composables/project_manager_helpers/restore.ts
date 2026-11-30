import { INITIAL_SCENE_ID, type ScenesSnapshot } from "@ogw_internal/stores/scenes/types";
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

type ScenesProject = ProjectSnapshot & { scenes: ScenesSnapshot };

// A project saved with a single scene opens as scene_1, showing all its data with the stores of that scene
function withScenes(snapshot: ProjectSnapshot): ScenesProject {
  if (snapshot.scenes !== undefined) {
    return { ...snapshot, scenes: snapshot.scenes };
  }
  const dataIds = (snapshot.data?.items ?? []).map((item) => fromLegacyDataId(item).data_id);
  return {
    ...snapshot,
    scenes: {
      scenes: [{ id: INITIAL_SCENE_ID, name: "Scene 1", view_id: "" }],
      contents: { [INITIAL_SCENE_ID]: dataIds },
      links: [],
      lastUsedSceneId: INITIAL_SCENE_ID,
      counter: 1,
    },
    [`treeview-${INITIAL_SCENE_ID}`]: snapshot.treeview,
    [`hybridViewer-${INITIAL_SCENE_ID}`]: snapshot.hybridViewer,
    [`dataStyle-${INITIAL_SCENE_ID}`]: snapshot.dataStyle,
  };
}

function sceneIds(project: ScenesProject): string[] {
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

  for (const sceneId of sceneIds(project)) {
    useTreeviewStore(sceneId).importStores(project[`treeview-${sceneId}`]);
  }
  if (project.data !== undefined) {
    await dataStore.importStores(project.data);
  }
  await Promise.all(
    sceneIds(project).map(async (sceneId) => {
      await useHybridViewerStore(sceneId).initHybridViewer();
    }),
  );
  await importWorkflowFromSnapshot(project.data?.items ?? [], project.scenes.contents);
}

async function restoreSceneView(project: ScenesProject, sceneId: string): Promise<void> {
  const dataStyleStore = useDataStyleStore(sceneId);
  await useHybridViewerStore(sceneId).importStores(project[`hybridViewer-${sceneId}`]);
  const dataStyle = project[`dataStyle-${sceneId}`];
  if (dataStyle !== undefined) {
    await dataStyleStore.importStores(dataStyle);
  }
  await dataStyleStore.applyAllStylesFromState();
}

async function restoreViews(project: ScenesProject): Promise<void> {
  restoreCrs(project);
  await useBasemapStore().importStores(project.basemap);
  await Promise.all(
    sceneIds(project).map(async (sceneId) => {
      await restoreSceneView(project, sceneId);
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

  for (const sceneId of sceneIds(project)) {
    useTreeviewStore(sceneId).finalizeImportSelection();
  }
  scenesStore.isImporting = false;
}

export { restoreProject };
