import type { Angle, Ratio } from "@ogw_front/types/geometry";
import type { CameraOptions, Vector3 } from "./vtk_types";
import { dot, normalize, radiansFromDegrees } from "@kitware/vtk.js/Common/Core/Math";
import { ALIGNMENT_THRESHOLD } from "./camera_helpers";

// Below this norm, relative to the input view up, the view up is taken as parallel to the direction
const PARALLEL_TOLERANCE = 1e-9;
const SCENE_Y: Vector3 = [0, 1, 0];
const SCENE_Z: Vector3 = [0, 0, 1];

// The bounds as xmin, xmax, ymin, ymax, zmin, zmax
type Bounds = [number, number, number, number, number, number];

interface LookAtTarget {
  // The point to look at, in scene coordinates
  focalPoint: Vector3;
  // Points from the focal point toward the camera
  direction: Vector3;
  viewUp?: Vector3;
  // When given, the distance is set so these bounds fit in the view
  fitBounds?: Bounds;
  // The viewport width divided by its height
  aspect: Ratio;
  // In degrees; replaces the current view angle when given
  viewAngle?: Angle;
}

function unitDirection(direction: Vector3): Vector3 {
  const unit: Vector3 = [...direction];
  if (normalize(unit) === 0) {
    throw new Error("Cannot look along a zero direction");
  }
  return unit;
}

// The part of `vector` perpendicular to the unit `direction`, normalized
function orthogonalUnit(vector: Vector3, direction: Vector3): Vector3 | undefined {
  const along = dot(vector, direction);
  const perpendicular: Vector3 = [
    vector[0] - along * direction[0],
    vector[1] - along * direction[1],
    vector[2] - along * direction[2],
  ];
  const length = normalize(perpendicular);
  if (length <= PARALLEL_TOLERANCE * Math.hypot(...vector)) {
    return undefined;
  }
  return perpendicular;
}

function lookAtViewUp(direction: Vector3, viewUp: Vector3 | undefined): Vector3 {
  if (viewUp) {
    const given = orthogonalUnit(viewUp, direction);
    if (!given) {
      throw new Error("The view up must not be parallel to the direction");
    }
    return given;
  }
  const nearZ = Math.abs(dot(direction, SCENE_Z)) > ALIGNMENT_THRESHOLD;
  const reference = nearZ ? SCENE_Y : SCENE_Z;
  // The threshold keeps the reference away from the direction, so the projection exists
  return orthogonalUnit(reference, direction) ?? reference;
}

function farthestCornerDistance(focalPoint: Vector3, bounds: Bounds): number {
  const [xmin, xmax, ymin, ymax, zmin, zmax] = bounds;
  return Math.hypot(
    Math.max(Math.abs(xmin - focalPoint[0]), Math.abs(xmax - focalPoint[0])),
    Math.max(Math.abs(ymin - focalPoint[1]), Math.abs(ymax - focalPoint[1])),
    Math.max(Math.abs(zmin - focalPoint[2]), Math.abs(zmax - focalPoint[2])),
  );
}

// The distance at which a sphere of `radius` fits both the vertical and the horizontal view angles
function fitDistance(radius: number, viewAngle: Angle, aspect: Ratio): number {
  const verticalHalfAngle = radiansFromDegrees(viewAngle / 2);
  const horizontalHalfAngle = Math.atan(Math.tan(verticalHalfAngle) * aspect);
  return radius / Math.sin(Math.min(verticalHalfAngle, horizontalHalfAngle));
}

// The camera looking at `target.focalPoint` from `target.direction`, in scene coordinates; the clipping range is kept for resetCameraClippingRange to update
function computeLookAtCamera(current: CameraOptions, target: LookAtTarget): CameraOptions {
  const { focalPoint, fitBounds, aspect } = target;
  const direction = unitDirection(target.direction);
  const viewAngle = target.viewAngle ?? current.view_angle;
  let { distance } = current;
  if (fitBounds) {
    const radius = farthestCornerDistance(focalPoint, fitBounds);
    // A point under the focal point has no size to fit: keep the distance rather than collapse onto it
    if (radius > 0) {
      distance = fitDistance(radius, viewAngle, aspect);
    }
  }
  return {
    focal_point: [...focalPoint],
    view_up: lookAtViewUp(direction, target.viewUp),
    position: [
      focalPoint[0] + distance * direction[0],
      focalPoint[1] + distance * direction[1],
      focalPoint[2] + distance * direction[2],
    ],
    view_angle: viewAngle,
    clipping_range: [...current.clipping_range],
    distance,
  };
}

export { computeLookAtCamera };
export type { Bounds, LookAtTarget };
