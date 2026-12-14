// Third party imports
import { expect } from "vitest";
import { newInstance as vtkCamera } from "@kitware/vtk.js/Rendering/Core/Camera";

// Local imports
import type { CameraOptions, Vector3 } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import { getCameraOptions } from "@ogw_internal/stores/hybrid_viewer/camera_animation";

const DISTANCE = 100;
const VIEW_ANGLE = 30;
const PRECISION = 6;

// A camera looking down the z axis at the origin from DISTANCE
function makeCamera(): CameraOptions {
  return getCameraOptions(
    vtkCamera({ position: [0, 0, DISTANCE], focalPoint: [0, 0, 0], viewAngle: VIEW_ANGLE }),
  );
}

function closeTo(vector: Vector3): unknown[] {
  return vector.map((value): unknown => expect.closeTo(value, PRECISION));
}

export { DISTANCE, VIEW_ANGLE, closeTo, makeCamera };
