import { lookDownOn, mapSceneBounds } from "./camera_orientation";
import type { MapBounds } from "@ogw_front/utils/visible_map_area";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { applyCameraOptions } from "./camera_helpers";
import { getCameraOptions } from "./camera_animation";
import { useHybridViewerCamera } from "./camera";
import { useHybridViewerCore } from "./core";

// Moves the camera above a map. Nothing to move in a viewer not shown yet: it looks at the map once
// Created
function focusCameraOnMap(viewerId: ViewerId, map: MapBounds): void {
  const renderer = useHybridViewerCore(viewerId).genericRenderWindow.value?.getRenderer();
  if (!renderer) {
    return;
  }
  const camera = renderer.getActiveCamera();
  const startOptions = getCameraOptions(camera);
  lookDownOn(renderer, mapSceneBounds(map));
  const targetOptions = getCameraOptions(camera);
  applyCameraOptions(camera, startOptions);
  useHybridViewerCamera(viewerId).setCamera(targetOptions);
}

export { focusCameraOnMap };
