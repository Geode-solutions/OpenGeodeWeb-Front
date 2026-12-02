// Local imports
import {
  INITIAL_VIEWER_ID,
  MAX_VIEWERS,
  type ViewerId,
  type ViewerLink,
  type ViewerMode,
  type ViewerRecord,
  type ViewersSnapshot,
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
// Third party imports
import { ref, toRaw } from "vue";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { defineStore } from "pinia";
import { forgetOrientationMarker } from "@ogw_front/composables/orientation_overlay";
import { openViewerScene } from "@ogw_internal/stores/scenes/viewer_scene";
import { useImportState } from "@ogw_internal/stores/scenes/import_state";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const viewerSchemas = viewer_schemas.opengeodeweb_viewer.viewer;

// An unknown id would create the stores of a scene that does not exist
function assertScene(scenes: readonly ViewerRecord[], viewerId: ViewerId): void {
  if (!scenes.some((scene) => scene.id === viewerId)) {
    throw new Error(`Unknown scene: ${viewerId}`);
  }
}

// A new scene takes the lowest number no open scene shows: its name, unlike its id, is reused
function freeSceneName(openScenes: readonly ViewerRecord[]): string {
  const names = new Set(openScenes.map((scene) => scene.name));
  let number = 1;
  while (names.has(`Scene ${number}`)) {
    number += 1;
  }
  return `Scene ${number}`;
}

// The only place that knows the content links: data are added to scenes here
export const useScenesStore = defineStore("scenes", () => {
  const scenes = ref<ViewerRecord[]>([]);
  const contents = ref<Record<ViewerId, DataId[]>>({});
  const links = ref<ViewerLink[]>([]);
  const lastUsedViewerId = ref<ViewerId>(INITIAL_VIEWER_ID);
  // Scene ids are never reused: viewer_<counter>
  const counter = ref(0);
  const importState = useImportState(scenes);

  // A scene and the scenes linked to it on content, keeping those where the data is not shown yet
  function contentTargets(viewerId: ViewerId, dataId: DataId): ViewerId[] {
    return [viewerId, ...linkedScenes(links.value, viewerId, "content")].filter(
      (targetId) => !(contents.value[targetId] ?? []).includes(dataId),
    );
  }

  async function addData(viewerId: ViewerId, dataId: DataId): Promise<void> {
    const targets = contentTargets(viewerId, dataId);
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
  async function newScene(prepare?: (viewerId: ViewerId) => void): Promise<ViewerId> {
    counter.value += 1;
    const viewerId = `viewer_${counter.value}`;
    const view_id = await openViewerScene(viewerId);
    prepare?.(viewerId);
    scenes.value.push({ id: viewerId, name: freeSceneName(scenes.value), view_id });
    contents.value[viewerId] = [];
    return viewerId;
  }

  // A new scene duplicates a source scene, given by the caller: it shows the same data
  async function createScene(mode: ViewerMode, sourceId: ViewerId): Promise<ViewerId> {
    if (scenes.value.length >= MAX_VIEWERS) {
      throw new Error(`A project shows at most ${MAX_VIEWERS} scenes`);
    }
    assertScene(scenes.value, sourceId);
    const viewerId = await newScene((newViewerId) => {
      copySceneView(sourceId, newViewerId);
    });
    const content = [...(contents.value[sourceId] ?? [])];
    contents.value[viewerId] = content;
    await duplicateSceneStores(sourceId, viewerId, content);
    if (mode === "duplicate_linked") {
      links.value = joinLink(links.value, sourceId, viewerId, ["camera", "content"]);
    }
    return viewerId;
  }

  async function closeScene(viewerId: ViewerId): Promise<void> {
    assertScene(scenes.value, viewerId);
    if (scenes.value.length <= 1) {
      throw new Error("The last scene cannot be closed");
    }
    const followers = followersToSync(viewerId, linkedScenes(links.value, viewerId, "camera"));
    await disposeSceneStores(viewerId);
    await useViewerStore().request({
      schema: viewerSchemas.delete_viewer,
      params: { viewer_id: viewerId },
    });
    useViewerStore().forget_view_size(viewerId);
    forgetOrientationMarker(viewerId);
    links.value = leaveLinks(links.value, viewerId);
    await syncFollowers(followers);
    const closedContent = contents.value[viewerId] ?? [];
    scenes.value = scenes.value.filter((scene) => scene.id !== viewerId);
    Reflect.deleteProperty(contents.value, viewerId);
    if (lastUsedViewerId.value === viewerId) {
      lastUsedViewerId.value = scenes.value[0]?.id ?? INITIAL_VIEWER_ID;
    }
    await deleteHiddenFromProject(contents.value, closedContent);
  }

  // The scene keeps what it shows and diverges from its group
  function unlink(viewerId: ViewerId): void {
    links.value = leaveLinks(links.value, viewerId);
  }

  // The scenes linked on camera take the z-scaling and the camera of the scene, without propagating them back
  async function propagateCamera(viewerId: ViewerId): Promise<void> {
    await propagateToLinkedScenes(linkedScenes(links.value, viewerId, "camera"), viewerId);
  }

  function setLastUsed(viewerId: ViewerId): void {
    lastUsedViewerId.value = viewerId;
  }

  function exportStores(): ViewersSnapshot {
    return {
      scenes: scenes.value,
      contents: contents.value,
      links: links.value,
      lastUsedViewerId: lastUsedViewerId.value,
      counter: counter.value,
    };
  }

  function clear(): void {
    scenes.value = [];
    contents.value = {};
    links.value = [];
    lastUsedViewerId.value = INITIAL_VIEWER_ID;
    counter.value = 0;
    importState.pendingImports.value = [];
  }

  // The viewer scenes of a project are created again, empty: its data are added to them by addData
  async function importStores(snapshot: ViewersSnapshot): Promise<void> {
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
    lastUsedViewerId.value = snapshot.lastUsedViewerId;
    counter.value = snapshot.counter;
  }

  // The viewer may hold the scenes of an earlier connection, after a reload or a reconnection: the viewer and the
  // Front start over from viewer_1 alone
  async function resetScenes(): Promise<ViewerId> {
    await useViewerStore().request({ schema: viewerSchemas.reset_viewers, params: {} });
    await disposeEverySceneStores(scenes.value);
    clear();
    return newScene();
  }

  return {
    scenes,
    contents,
    links,
    lastUsedViewerId,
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

export type { ViewerId, ViewersSnapshot } from "@ogw_internal/stores/scenes/types";
