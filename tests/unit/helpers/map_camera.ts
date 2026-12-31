import type { CameraOptions, Vector3 } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import { dot, subtract } from "@kitware/vtk.js/Common/Core/Math";
import { BOUNDS } from "@ogw_tests/unit/helpers/chosen_area";
import type { MockInstance } from "vitest";
import { mockAs } from "@ogw_tests/utils";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";
import { visibleMapArea } from "@ogw_front/utils/visible_map_area";

const SQUARE = 1;
const CENTER: Vector3 = [(BOUNDS.x_min + BOUNDS.x_max) / 2, (BOUNDS.y_min + BOUNDS.y_max) / 2, 0];
const CORNERS: Vector3[] = [
  [BOUNDS.x_min, BOUNDS.y_min, 0],
  [BOUNDS.x_min, BOUNDS.y_max, 0],
  [BOUNDS.x_max, BOUNDS.y_min, 0],
  [BOUNDS.x_max, BOUNDS.y_max, 0],
];

interface CameraRequest {
  schema: unknown;
  params: { camera_options: CameraOptions };
}

// The last camera sent to the viewer
function lastSentCamera(request: MockInstance): CameraOptions {
  const { update_camera } = viewer_schemas.opengeodeweb_viewer.viewer;
  const calls = request.mock.calls.map(([call]) => mockAs<CameraRequest>(call));
  const last = calls.findLast(({ schema }) => schema === update_camera);
  if (!last) {
    throw new Error("No camera was sent to the viewer");
  }
  return last.params.camera_options;
}

// The unit vector from the camera to its focal point
function viewDirection({ focal_point, position }: CameraOptions): Vector3 {
  const forward = subtract(focal_point, position, [0, 0, 0]);
  const length = Math.hypot(...forward);
  return [forward[0] / length, forward[1] / length, forward[2] / length];
}

// Whether the clipping range cuts nothing of the map
function mapInRange(camera: CameraOptions): boolean {
  const forward = viewDirection(camera);
  const [near, far] = camera.clipping_range;
  return CORNERS.map((corner) => dot(subtract(corner, camera.position, [0, 0, 0]), forward)).every(
    (depth) => near < depth && depth < far,
  );
}

// What tells that a camera shows the whole map from above
function mapView(camera: CameraOptions): Record<string, unknown> {
  return {
    focal_point: camera.focal_point,
    view_up: camera.view_up,
    above: camera.position[2] > 0,
    visible: visibleMapArea(camera, SQUARE, 0, BOUNDS),
    inRange: mapInRange(camera),
  };
}

const TOP_VIEW = {
  focal_point: CENTER,
  view_up: [0, 1, 0],
  above: true,
  visible: BOUNDS,
  inRange: true,
};

export { CENTER, TOP_VIEW, lastSentCamera, mapInRange, mapView, viewDirection };
