import type { CameraOptions, vtkCamera } from "./vtk_types";
import { applyCameraOptions, getImageStyle } from "./camera_helpers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { getCameraOptions } from "./camera_animation";
import { linkedViewersOf } from "@ogw_internal/stores/viewers/viewers_port";
import { onScopeDispose } from "vue";
import { reportError } from "@ogw_internal/utils/error_feedback";
import { runInViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
import { useHybridViewerCamera } from "./camera";
import { useHybridViewerCore } from "./core";

// The viewers whose local camera is being moved by another viewer: they must not move it back
const following = new Set<ViewerId>();
// The tracking of the local camera of each viewer, stopped when the viewer closes or gets a new camera
const trackings = new Map<ViewerId, { unsubscribe: () => void }>();

function stopTracking(viewerId: ViewerId): void {
  trackings.get(viewerId)?.unsubscribe();
  trackings.delete(viewerId);
}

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
function previewLinkedCameras(viewerId: ViewerId, options: CameraOptions): void {
  if (following.has(viewerId)) {
    return;
  }
  try {
    for (const targetId of linkedViewersOf(viewerId)) {
      followCamera(targetId, options);
    }
  } catch (error) {
    reportError(`camera preview from ${viewerId}`, error);
  }
}

// The camera options of the viewer follow its local camera; the linked viewers follow a move live, their viewer
// Cameras are synced when it ends
function trackLocalCamera(viewerId: ViewerId, camera: vtkCamera): void {
  const { camera_options } = useHybridViewerCamera(viewerId);
  const { is_moving } = useHybridViewerCore(viewerId);
  Object.assign(camera_options, getCameraOptions(camera));
  stopTracking(viewerId);
  const tracking = camera.onModified(() => {
    const options = getCameraOptions(camera);
    Object.assign(camera_options, options);
    if (is_moving.value) {
      previewLinkedCameras(viewerId, options);
    }
  });
  trackings.set(viewerId, tracking);
  runInViewerScope(viewerId, "localCameraTracking", () => {
    onScopeDispose(() => {
      stopTracking(viewerId);
    });
    return true;
  });
}

export { trackLocalCamera };
