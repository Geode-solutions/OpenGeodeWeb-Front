import type { CameraOptions, vtkCamera } from "./vtk_types";
import { applyCameraOptions, getImageStyle } from "./camera_helpers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { getCameraOptions } from "./camera_animation";
import { linkedViewers } from "@ogw_internal/stores/viewers/links";
import { loadViewersStore } from "@ogw_internal/stores/viewers/load_store";
import { reportError } from "@ogw_internal/utils/error_feedback";
import { useHybridViewerCamera } from "./camera";
import { useHybridViewerCore } from "./core";

// The viewers whose local camera is being moved by another viewer: they must not move it back
const following = new Set<ViewerId>();

// Moves the local camera of a viewer, so that it shows its light viewables instead of the image of the viewer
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

// While the camera of a viewer moves, the viewers linked to it on camera follow it locally: the viewer cameras are
// Synced once the move ends
async function previewLinkedCameras(viewerId: ViewerId, options: CameraOptions): Promise<void> {
  if (following.has(viewerId)) {
    return;
  }
  try {
    const viewersStore = await loadViewersStore();
    for (const targetId of linkedViewers(viewersStore.links, viewerId, "camera")) {
      followCamera(targetId, options);
    }
  } catch (error) {
    reportError(`camera preview from viewer ${viewerId}`, error);
  }
}

// The camera options of the viewer follow its local camera; the linked viewers follow a move live, their viewer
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
