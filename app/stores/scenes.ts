// Third party imports
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { defineStore } from "pinia";
import { ref } from "vue";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import {
  INITIAL_SCENE_ID,
  MAX_SCENES,
  type SceneId,
  type SceneLink,
  type SceneMode,
  type SceneRecord,
} from "@ogw_internal/stores/scenes/types";
import {
  addToSceneStores,
  deleteFromProject,
  disposeSceneStores,
  duplicateSceneStores,
  removeFromSceneStores,
} from "@ogw_internal/stores/scenes/scene_stores";
import { joinLink, leaveLinks, linkedScenes } from "@ogw_internal/stores/scenes/links";
import { afterViewerReset } from "@ogw_front/composables/viewer_reset";
import { propagateToLinkedScenes } from "@ogw_internal/stores/scenes/camera_link";
import { useImportState } from "@ogw_internal/stores/scenes/import_state";
import { useViewerStore } from "@ogw_front/stores/viewer";

const viewerSchemas = viewer_schemas.opengeodeweb_viewer.viewer;

interface ScenesSnapshot {
  scenes: SceneRecord[];
  contents: Record<SceneId, DataId[]>;
  links: SceneLink[];
  lastUsedSceneId: SceneId;
  counter: number;
}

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

  // A data stays in the project while a scene shows it
  async function deleteIfHidden(dataIds: readonly DataId[]): Promise<void> {
    const shown = new Set(Object.values(contents.value).flat());
    await Promise.all(
      dataIds
        .filter((dataId) => !shown.has(dataId))
        .map(async (dataId) => {
          await deleteFromProject(dataId);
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
    await deleteIfHidden([dataId]);
  }

  async function newScene(): Promise<SceneId> {
    counter.value += 1;
    const sceneId = `scene_${counter.value}`;
    const viewerStore = useViewerStore();
    const { view_id } = await viewerStore.request({
      schema: viewerSchemas.create_scene,
      params: { scene_id: sceneId },
    });
    // A new viewer scene draws the app colors, not its own
    await afterViewerReset(viewerStore.request, sceneId);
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
    await deleteIfHidden(closedContent);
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

  function importStores(snapshot: ScenesSnapshot): void {
    scenes.value = structuredClone(snapshot.scenes);
    contents.value = structuredClone(snapshot.contents);
    links.value = structuredClone(snapshot.links);
    lastUsedSceneId.value = snapshot.lastUsedSceneId;
    counter.value = snapshot.counter;
  }

  function clear(): void {
    scenes.value = [];
    contents.value = {};
    links.value = [];
    lastUsedSceneId.value = INITIAL_SCENE_ID;
    counter.value = 0;
  }

  // The viewer may hold the scenes of an earlier connection, after a reload or a reconnection: the viewer and the
  // Front start over from scene_1 alone
  async function resetScenes(): Promise<SceneId> {
    await useViewerStore().request({ schema: viewerSchemas.reset_scenes, params: {} });
    await Promise.all(
      scenes.value.map(async (scene) => {
        await disposeSceneStores(scene.id);
      }),
    );
    clear();
    return createScene("empty");
  }

  return {
    scenes,
    contents,
    links,
    lastUsedSceneId,
    counter,
    ...useImportState(scenes),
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

export type { ScenesSnapshot };
