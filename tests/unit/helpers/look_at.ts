import {
  distance2BetweenPoints,
  radiansFromDegrees,
  subtract,
} from "@kitware/vtk.js/Common/Core/Math";

import type { Vector3 } from "@ogw_internal/stores/hybrid_viewer/vtk_types";

// The distance between two vectors, to assert they match with toBeCloseTo(0)
function vectorGap(actual: Vector3, expected: Vector3): number {
  return Math.sqrt(distance2BetweenPoints(actual, expected));
}

// The vector from the focal point to the camera
function cameraOffset(position: Vector3, focalPoint: Vector3): Vector3 {
  return subtract(position, focalPoint, [0, 0, 0]);
}

function halfAngleRadians(viewAngle: number): number {
  return radiansFromDegrees(viewAngle / 2);
}

export { cameraOffset, halfAngleRadians, vectorGap };
