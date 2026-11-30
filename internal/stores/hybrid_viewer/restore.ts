import { isCameraOptions, useHybridViewerCamera } from "./camera";
import type { CameraOptions } from "./vtk_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { SceneId } from "@ogw_internal/stores/scenes/types";
import { loadScenesStore } from "@ogw_internal/stores/scenes/load_store";
import { toRaw } from "vue";
import { useHybridViewerScene } from "./scene";

interface ShownScene {
  view_id: string;
  content: DataId[];
}

// The view of the scene in the viewer, and the data the scene shows
async function shownScene(sceneId: SceneId): Promise<ShownScene> {
  const scenesStore = await loadScenesStore();
  const scene = scenesStore.scenes.find((record) => record.id === sceneId);
  if (!scene) {
    throw new Error(`Unknown scene: ${sceneId}`);
  }
  return { view_id: scene.view_id, content: scenesStore.contents[sceneId] ?? [] };
}

// A duplicated scene holds the camera of its source scene before its viewer has a camera
function copiedCamera(sceneId: SceneId): CameraOptions | undefined {
  const { camera_options } = useHybridViewerCamera(sceneId);
  if (!isCameraOptions(camera_options)) {
    return undefined;
  }
  return structuredClone(toRaw(camera_options));
}

// A duplicated scene shows the content, the z-scaling and the camera copied from its source scene
async function restoreScene(
  sceneId: SceneId,
  content: readonly DataId[],
  camera: CameraOptions | undefined,
): Promise<void> {
  const { addItem, setZScaling, zScale } = useHybridViewerScene(sceneId);
  await Promise.all(
    content.map(async (dataId) => {
      await addItem(dataId);
    }),
  );
  if (zScale.value !== 1) {
    await setZScaling(zScale.value, false);
  }
  if (camera) {
    await useHybridViewerCamera(sceneId).setCameraOptions(camera, false);
  }
}

export { copiedCamera, restoreScene, shownScene };
