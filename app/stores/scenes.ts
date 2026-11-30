// Third party imports
import { ref, toRaw } from "vue";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { defineStore } from "pinia";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import {
  INITIAL_SCENE_ID,
  MAX_SCENES,
  type SceneId,
  type SceneLink,
  type SceneMode,
  type SceneRecord,
  type ScenesSnapshot,
} from "@ogw_internal/stores/scenes/types";
import {
  addToSceneStores,
  deleteHiddenFromProject,
  disposeEverySceneStores,
  disposeSceneStores,
  duplicateSceneStores,
  removeFromSceneStores,
} from "@ogw_internal/stores/scenes/scene_stores";
import { joinLink, leaveLinks, linkedScenes } from "@ogw_internal/stores/scenes/links";
import { openViewerScene } from "@ogw_internal/stores/scenes/viewer_scene";
import { propagateToLinkedScenes } from "@ogw_internal/stores/scenes/camera_link";
import { useImportState } from "@ogw_internal/stores/scenes/import_state";
import { useViewerStore } from "@ogw_front/stores/viewer";

const viewerSchemas = viewer_schemas.opengeodeweb_viewer.viewer;

// An unknown id would create the stores of a scene that does not exist
function assertScene(scenes: readonly SceneRecord[], sceneId: SceneId): void {
  if (!scenes.some((scene) => scene.id === sceneId)) {
    throw new Error(`Unknown scene: ${sceneId}`);
  }
}

// The only place that knows the content links: data are added to and removed from scenes here
export const useScenesStore = defineStore("scenes", () => {
  const scenes = ref<SceneRecord[]>([]);
  const contents = ref<Record<SceneId, DataId[]>>({});
  const links = ref<SceneLink[]>([]);
  const lastUsedSceneId = ref<SceneId>(INITIAL_SCENE_ID);
  // Scene ids are never reused: scene_<counter>
  const counter = ref(0);
  const importState = useImportState(scenes);

  // A scene and the scenes linked to it on content, keeping those where the data is shown or not
  function contentTargets(sceneId: SceneId, dataId: DataId, shown: boolean): SceneId[] {
    return [sceneId, ...linkedScenes(links.value, sceneId, "content")].filter(
      (targetId) => (contents.value[targetId] ?? []).includes(dataId) === shown,
    );
  }

  async function addData(sceneId: SceneId, dataId: DataId): Promise<void> {
    const targets = contentTargets(sceneId, dataId, false);
    for (const targetId of targets) {
      contents.value[targetId] = [...(contents.value[targetId] ?? []), dataId];
    }
    await Promise.all(
      targets.map(async (targetId) => {
        await addToSceneStores(targetId, dataId);
      }),
    );
  }

  async function removeData(sceneId: SceneId, dataId: DataId): Promise<void> {
    const targets = contentTargets(sceneId, dataId, true);
    // A data the scene does not show is neither removed nor deleted
    if (targets.length === 0) {
      return;
    }
    for (const targetId of targets) {
      contents.value[targetId] = (contents.value[targetId] ?? []).filter((id) => id !== dataId);
    }
    await Promise.all(
      targets.map(async (targetId) => {
        await removeFromSceneStores(targetId, dataId);
      }),
    );
    await deleteHiddenFromProject(contents.value, [dataId]);
  }

  async function newScene(): Promise<SceneId> {
    counter.value += 1;
    const sceneId = `scene_${counter.value}`;
    const view_id = await openViewerScene(sceneId);
    scenes.value.push({ id: sceneId, name: `Scene ${counter.value}`, view_id });
    contents.value[sceneId] = [];
    return sceneId;
  }

  // A duplicated scene shows the data of its source scene, given by the caller
  async function createScene(mode: SceneMode, sourceId?: SceneId): Promise<SceneId> {
    if (scenes.value.length >= MAX_SCENES) {
      throw new Error(`A project shows at most ${MAX_SCENES} scenes`);
    }
    if (mode === "empty") {
      return newScene();
    }
    if (sourceId === undefined) {
      throw new Error("A duplicated scene needs its source scene");
    }
    assertScene(scenes.value, sourceId);
    const sceneId = await newScene();
    const content = [...(contents.value[sourceId] ?? [])];
    contents.value[sceneId] = content;
    await duplicateSceneStores(sourceId, sceneId, content);
    if (mode === "duplicate_linked") {
      links.value = joinLink(links.value, sourceId, sceneId, ["camera", "content"]);
    }
    return sceneId;
  }

  async function closeScene(sceneId: SceneId): Promise<void> {
    assertScene(scenes.value, sceneId);
    if (scenes.value.length <= 1) {
      throw new Error("The last scene cannot be closed");
    }
    await disposeSceneStores(sceneId);
    await useViewerStore().request({
      schema: viewerSchemas.delete_scene,
      params: { scene_id: sceneId },
    });
    links.value = leaveLinks(links.value, sceneId);
    const closedContent = contents.value[sceneId] ?? [];
    scenes.value = scenes.value.filter((scene) => scene.id !== sceneId);
    Reflect.deleteProperty(contents.value, sceneId);
    if (lastUsedSceneId.value === sceneId) {
      lastUsedSceneId.value = scenes.value[0]?.id ?? INITIAL_SCENE_ID;
    }
    await deleteHiddenFromProject(contents.value, closedContent);
  }

  // The scene keeps what it shows and diverges from its group
  function unlink(sceneId: SceneId): void {
    links.value = leaveLinks(links.value, sceneId);
  }

  // The scenes linked on camera take the z-scaling and the camera of the scene, without propagating them back
  async function propagateCamera(sceneId: SceneId): Promise<void> {
    await propagateToLinkedScenes(linkedScenes(links.value, sceneId, "camera"), sceneId);
  }

  function setLastUsed(sceneId: SceneId): void {
    lastUsedSceneId.value = sceneId;
  }

  function exportStores(): ScenesSnapshot {
    return {
      scenes: scenes.value,
      contents: contents.value,
      links: links.value,
      lastUsedSceneId: lastUsedSceneId.value,
      counter: counter.value,
    };
  }

  function clear(): void {
    scenes.value = [];
    contents.value = {};
    links.value = [];
    lastUsedSceneId.value = INITIAL_SCENE_ID;
    counter.value = 0;
    importState.pendingImports.value = [];
  }

  // The viewer scenes of a project are created again, empty: its data are added to them by addData
  async function importStores(snapshot: ScenesSnapshot): Promise<void> {
    await disposeEverySceneStores(scenes.value);
    clear();
    scenes.value = await Promise.all(
      snapshot.scenes.map(async (scene) => {
        const view_id = await openViewerScene(scene.id);
        return { id: scene.id, name: scene.name, view_id };
      }),
    );
    contents.value = Object.fromEntries(scenes.value.map((scene) => [scene.id, []]));
    links.value = structuredClone(toRaw(snapshot.links));
    lastUsedSceneId.value = snapshot.lastUsedSceneId;
    counter.value = snapshot.counter;
  }

  // The viewer may hold the scenes of an earlier connection, after a reload or a reconnection: the viewer and the
  // Front start over from scene_1 alone
  async function resetScenes(): Promise<SceneId> {
    await useViewerStore().request({ schema: viewerSchemas.reset_scenes, params: {} });
    await disposeEverySceneStores(scenes.value);
    clear();
    return createScene("empty");
  }

  return {
    scenes,
    contents,
    links,
    lastUsedSceneId,
    counter,
    ...importState,
    createScene,
    closeScene,
    addData,
    removeData,
    unlink,
    propagateCamera,
    setLastUsed,
    exportStores,
    importStores,
    resetScenes,
    clear,
  };
});

export type { SceneId, ScenesSnapshot } from "@ogw_internal/stores/scenes/types";
