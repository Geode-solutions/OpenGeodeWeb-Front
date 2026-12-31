import { ORIENTATIONS, applyCameraOptions, useHybridViewerCamera } from "./camera";
import type { MapBounds } from "@ogw_front/utils/visible_map_area";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { getCameraOptions } from "./camera_animation";
import { useHybridViewerCore } from "./core";

// Looks straight down on a map lying at the height 0, north up. Only the viewer draws the map: the
// Local scene has no actor to frame, nor to get a clipping range from. Nothing to move in a viewer
// Not shown yet
function focusCameraOnMap(viewerId: ViewerId, map: MapBounds): void {
  const renderer = useHybridViewerCore(viewerId).genericRenderWindow.value?.getRenderer();
  if (!renderer) {
    return;
  }
  const camera = renderer.getActiveCamera();
  const startOptions = getCameraOptions(camera);
  applyCameraOptions(camera, { ...startOptions, ...ORIENTATIONS.zplus, focal_point: [0, 0, 0] });
  renderer.resetCamera([map.x_min, map.x_max, map.y_min, map.y_max, 0, 0]);
  const targetOptions = getCameraOptions(camera);
  applyCameraOptions(camera, startOptions);
  useHybridViewerCamera(viewerId).setCamera(targetOptions);
}

export { focusCameraOnMap };
