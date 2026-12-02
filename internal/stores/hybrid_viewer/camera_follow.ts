import type { CameraOptions, vtkCamera } from "./vtk_types";
import { applyCameraOptions, getImageStyle } from "./camera_helpers";
import type { ViewerId } from "@ogw_internal/stores/scenes/types";
import { getCameraOptions } from "./camera_animation";
import { linkedScenes } from "@ogw_internal/stores/scenes/links";
import { loadScenesStore } from "@ogw_internal/stores/scenes/load_store";
import { reportError } from "@ogw_internal/utils/error_feedback";
import { useHybridViewerCamera } from "./camera";
import { useHybridViewerCore } from "./core";

// The scenes whose local camera is being moved by another scene: they must not move it back
const following = new Set<ViewerId>();

// Moves the local camera of a scene, so that it shows its light viewables instead of the image of the viewer
function followCamera(viewerId: ViewerId, options: CameraOptions): void {
  const { genericRenderWindow } = useHybridViewerCore(viewerId);
  if (!genericRenderWindow.value) {
    return;
  }
  const imageStyle = getImageStyle(viewerId);
  if (imageStyle) {
    imageStyle.opacity = "0";
  }
  const renderer = genericRenderWindow.value.getRenderer();
  following.add(viewerId);
  try {
    applyCameraOptions(renderer.getActiveCamera(), options);
  } finally {
    following.delete(viewerId);
  }
  renderer.resetCameraClippingRange();
  genericRenderWindow.value.getRenderWindow().render();
}

// While the camera of a scene moves, the scenes linked to it on camera follow it locally: the viewer cameras are
// Synced once the move ends
async function previewLinkedCameras(viewerId: ViewerId, options: CameraOptions): Promise<void> {
  if (following.has(viewerId)) {
    return;
  }
  try {
    const scenesStore = await loadScenesStore();
    for (const targetId of linkedScenes(scenesStore.links, viewerId, "camera")) {
      followCamera(targetId, options);
    }
  } catch (error) {
    reportError(`camera preview from scene ${viewerId}`, error);
  }
}

// The camera options of the scene follow its local camera; the linked scenes follow a move live, their viewer
// Cameras are synced when it ends
function trackLocalCamera(viewerId: ViewerId, camera: vtkCamera): void {
  const { camera_options } = useHybridViewerCamera(viewerId);
  const { is_moving } = useHybridViewerCore(viewerId);
  Object.assign(camera_options, getCameraOptions(camera));
  camera.onModified(() => {
    const options = getCameraOptions(camera);
    Object.assign(camera_options, options);
    if (is_moving.value) {
      void previewLinkedCameras(viewerId, options);
    }
  });
}

export { trackLocalCamera };
