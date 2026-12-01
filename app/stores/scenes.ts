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
  copySceneView,
  deleteHiddenFromProject,
  disposeEverySceneStores,
  disposeSceneStores,
  duplicateSceneStores,
} from "@ogw_internal/stores/scenes/scene_stores";
import {
  followersToSync,
  propagateToLinkedScenes,
  syncFollowers,
} from "@ogw_internal/stores/scenes/camera_link";
import { joinLink, leaveLinks, linkedScenes } from "@ogw_internal/stores/scenes/links";
import { forgetOrientationMarker } from "@ogw_front/composables/orientation_overlay";
import { openViewerScene } from "@ogw_internal/stores/scenes/viewer_scene";
import { useImportState } from "@ogw_internal/stores/scenes/import_state";
import { useViewerStore } from "@ogw_front/stores/viewer";

const viewerSchemas = viewer_schemas.opengeodeweb_viewer.viewer;

// An unknown id would create the stores of a scene that does not exist
function assertScene(scenes: readonly SceneRecord[], sceneId: SceneId): void {
  if (!scenes.some((scene) => scene.id === sceneId)) {
    throw new Error(`Unknown scene: ${sceneId}`);
  }
}

// A new scene takes the lowest number no open scene shows: its name, unlike its id, is reused
function freeSceneName(openScenes: readonly SceneRecord[]): string {
  const names = new Set(openScenes.map((scene) => scene.name));
  let number = 1;
  while (names.has(`Scene ${number}`)) {
    number += 1;
  }
  return `Scene ${number}`;
}

// The only place that knows the content links: data are added to scenes here
export const useScenesStore = defineStore("scenes", () => {
  const scenes = ref<SceneRecord[]>([]);
  const contents = ref<Record<SceneId, DataId[]>>({});
  const links = ref<SceneLink[]>([]);
  const lastUsedSceneId = ref<SceneId>(INITIAL_SCENE_ID);
  // Scene ids are never reused: scene_<counter>
  const counter = ref(0);
  const importState = useImportState(scenes);

  // A scene and the scenes linked to it on content, keeping those where the data is not shown yet
  function contentTargets(sceneId: SceneId, dataId: DataId): SceneId[] {
    return [sceneId, ...linkedScenes(links.value, sceneId, "content")].filter(
      (targetId) => !(contents.value[targetId] ?? []).includes(dataId),
    );
  }

  async function addData(sceneId: SceneId, dataId: DataId): Promise<void> {
    const targets = contentTargets(sceneId, dataId);
    for (const targetId of targets) {
      contents.value[targetId] = [...(contents.value[targetId] ?? []), dataId];
    }
    await Promise.all(
      targets.map(async (targetId) => {
        await addToSceneStores(targetId, dataId);
      }),
    );
  }

  // The scene is prepared before it is shown: its views mount as soon as it is listed
  async function newScene(prepare?: (sceneId: SceneId) => void): Promise<SceneId> {
    counter.value += 1;
    const sceneId = `scene_${counter.value}`;
    const view_id = await openViewerScene(sceneId);
    prepare?.(sceneId);
    scenes.value.push({ id: sceneId, name: freeSceneName(scenes.value), view_id });
    contents.value[sceneId] = [];
    return sceneId;
  }

  // A new scene duplicates a source scene, given by the caller: it shows the same data
  async function createScene(mode: SceneMode, sourceId: SceneId): Promise<SceneId> {
    if (scenes.value.length >= MAX_SCENES) {
      throw new Error(`A project shows at most ${MAX_SCENES} scenes`);
    }
    assertScene(scenes.value, sourceId);
    const sceneId = await newScene((newSceneId) => {
      copySceneView(sourceId, newSceneId);
    });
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
    const followers = followersToSync(sceneId, linkedScenes(links.value, sceneId, "camera"));
    await disposeSceneStores(sceneId);
    await useViewerStore().request({
      schema: viewerSchemas.delete_scene,
      params: { scene_id: sceneId },
    });
    useViewerStore().forget_view_size(sceneId);
    forgetOrientationMarker(sceneId);
    links.value = leaveLinks(links.value, sceneId);
    await syncFollowers(followers);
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
    return newScene();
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
