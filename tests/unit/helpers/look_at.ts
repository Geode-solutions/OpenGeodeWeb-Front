import {
  distance2BetweenPoints,
  normalize,
  radiansFromDegrees,
  subtract,
} from "@kitware/vtk.js/Common/Core/Math";

import type { Angle } from "@ogw_front/types/geometry";
import type { Vector3 } from "@ogw_internal/stores/hybrid_viewer/vtk_types";

// The distance between two vectors, to assert they match with toBeCloseTo(0)
function vectorGap(actual: Vector3, expected: Vector3): number {
  return Math.sqrt(distance2BetweenPoints(actual, expected));
}

// The vector from the focal point to the camera
function cameraOffset(position: Vector3, focalPoint: Vector3): Vector3 {
  return subtract(position, focalPoint, [0, 0, 0]);
}

function halfAngleRadians(viewAngle: Angle): number {
  return radiansFromDegrees(viewAngle / 2);
}

// The distance that fits a sphere of this radius, when the vertical view angle is the limiting one
function fitDistance(radius: number, viewAngle: Angle): number {
  return radius / Math.sin(halfAngleRadians(viewAngle));
}

// The direction scaled to this length
function scaledOffset(direction: Vector3, distance: number): Vector3 {
  const unit: Vector3 = [...direction];
  normalize(unit);
  return [unit[0] * distance, unit[1] * distance, unit[2] * distance];
}

export { cameraOffset, fitDistance, halfAngleRadians, scaledOffset, vectorGap };
