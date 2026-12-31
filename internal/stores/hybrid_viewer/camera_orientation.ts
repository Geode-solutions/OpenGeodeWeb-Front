import {
  ALIGNMENT_THRESHOLD,
  BUMP_MULTIPLIER,
  type CameraOrientationKey,
  EASE_EXPONENT,
  ORIENTATIONS,
  applyCameraOptions,
  getImageStyle,
} from "./camera_helpers";
import {
  LONG_ANIMATION_DURATION,
  SHORT_ANIMATION_DURATION,
  animateCamera,
  getCameraOptions,
} from "./camera_animation";
import { type MapBounds, covers } from "@ogw_front/utils/visible_map_area";
import { requireRenderWindow, useHybridViewerCore } from "./core";
import type { Bounds } from "./look_at";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { boxesExtent } from "@ogw_front/stores/basemap_helpers/extent";
import { dot } from "@kitware/vtk.js/Common/Core/Math";
import { entryBounds } from "./parts";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useHybridDb } from "./hybrid_db";
import type { vtkRenderer } from "./vtk_types";

// The map lies at the height 0
function mapSceneBounds({ x_min, x_max, y_min, y_max }: MapBounds): Bounds {
  return [x_min, x_max, y_min, y_max, 0, 0];
}

// Only the viewer draws the map: the bounds of the one of the chosen area, when the local scene has
// Nothing else to frame. Undefined, vtk.js takes the bounds of the actors
function mapBoundsToFrame(viewerId: ViewerId): Bounds | undefined {
  if (Object.keys(useHybridDb(viewerId)).length > 0) {
    return undefined;
  }
  const { mapArea } = useCrsStore();
  return mapArea && mapSceneBounds(mapArea.bounds);
}

// Whether everything the local scene shows, data in local coordinates included, lies on the map of the
// Chosen area: the camera stays where the user chose to look
function isSceneOnMap(viewerId: ViewerId): boolean {
  const { mapArea } = useCrsStore();
  if (mapArea === undefined) {
    return false;
  }
  const scene = boxesExtent(
    Object.values(useHybridDb(viewerId)).map((entry) => entryBounds(entry)),
  );
  return scene !== undefined && covers(mapArea.bounds, scene.bounds);
}

// Puts the local camera straight above a map, north up
function lookDownOn(renderer: vtkRenderer, bounds: Bounds): void {
  const camera = renderer.getActiveCamera();
  applyCameraOptions(camera, {
    ...getCameraOptions(camera),
    ...ORIENTATIONS.zplus,
    focal_point: [0, 0, 0],
  });
  renderer.resetCamera(bounds);
}

// Frames the data from the direction of the local camera, or the map from above: seen from the
// Side, it would only be a line
function frameScene(viewerId: ViewerId, renderer: vtkRenderer): void {
  const map = mapBoundsToFrame(viewerId);
  if (map) {
    lookDownOn(renderer, map);
  } else {
    renderer.resetCamera();
  }
}

function animateCameraOrientation(
  viewerId: ViewerId,
  orientation: CameraOrientationKey,
  syncRemoteCamera: () => void,
): void {
  const config = ORIENTATIONS[orientation.toLowerCase()];
  if (!config) {
    return;
  }
  const { genericRenderWindow, is_moving } = useHybridViewerCore(viewerId);
  const imageStyle = getImageStyle(viewerId);
  const renderer = requireRenderWindow(genericRenderWindow).getRenderer();
  const camera = renderer.getActiveCamera();
  const startState = getCameraOptions(camera);
  applyCameraOptions(camera, {
    ...config,
    focal_point: [0, 0, 0],
  });
  renderer.resetCamera(mapBoundsToFrame(viewerId));
  const targetState = getCameraOptions(camera);
  applyCameraOptions(camera, startState);
  const alignment = dot(camera.getDirectionOfProjection(), config.position);
  const duration =
    alignment > ALIGNMENT_THRESHOLD ? LONG_ANIMATION_DURATION : SHORT_ANIMATION_DURATION;
  is_moving.value = true;
  if (imageStyle) {
    imageStyle.opacity = "0";
  }
  animateCamera({
    camera,
    startState,
    targetState,
    duration,
    bumpMultiplier: BUMP_MULTIPLIER,
    easeExponent: EASE_EXPONENT,
    onUpdate: () => {
      const renderWindow = requireRenderWindow(genericRenderWindow).getRenderWindow();
      renderWindow.render();
    },
    onEnd: () => {
      is_moving.value = false;
      syncRemoteCamera();
    },
  });
}

export {
  animateCameraOrientation,
  frameScene,
  isSceneOnMap,
  lookDownOn,
  mapBoundsToFrame,
  mapSceneBounds,
};
