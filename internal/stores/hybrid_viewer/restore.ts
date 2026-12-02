import { isCameraOptions, useHybridViewerCamera } from "./camera";
import type { CameraOptions } from "./vtk_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ViewerId } from "@ogw_internal/stores/scenes/types";
import { loadScenesStore } from "@ogw_internal/stores/scenes/load_store";
import { toRaw } from "vue";
import { useHybridViewerScene } from "./scene";

interface ShownScene {
  view_id: string;
  content: DataId[];
}

// The view of the scene in the viewer, and the data the scene shows
async function shownScene(viewerId: ViewerId): Promise<ShownScene> {
  const scenesStore = await loadScenesStore();
  const scene = scenesStore.scenes.find((record) => record.id === viewerId);
  if (!scene) {
    throw new Error(`Unknown scene: ${viewerId}`);
  }
  return { view_id: scene.view_id, content: scenesStore.contents[viewerId] ?? [] };
}

// A duplicated scene holds the camera of its source scene before its viewer has a camera
function copiedCamera(viewerId: ViewerId): CameraOptions | undefined {
  const { camera_options } = useHybridViewerCamera(viewerId);
  if (!isCameraOptions(camera_options)) {
    return undefined;
  }
  return structuredClone(toRaw(camera_options));
}

// A duplicated scene shows the content, the z-scaling and the camera copied from its source scene
async function restoreScene(
  viewerId: ViewerId,
  content: readonly DataId[],
  camera: CameraOptions | undefined,
): Promise<void> {
  const { addItem, setZScaling, zScale } = useHybridViewerScene(viewerId);
  await Promise.all(
    content.map(async (dataId) => {
      await addItem(dataId);
    }),
  );
  if (zScale.value !== 1) {
    await setZScaling(zScale.value, false);
  }
  if (camera) {
    await useHybridViewerCamera(viewerId).setCameraOptions(camera, false);
  }
}

export { copiedCamera, restoreScene, shownScene };
