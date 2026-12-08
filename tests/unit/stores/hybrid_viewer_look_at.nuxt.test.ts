import { describe, expect, test, vi } from "vitest";

import type { CameraOptions, Vector3 } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import { cameraOffset, halfAngleRadians, vectorGap } from "@ogw_tests/unit/helpers/look_at";
import { computeLookAtCamera } from "@ogw_internal/stores/hybrid_viewer/look_at";
import { dot } from "@kitware/vtk.js/Common/Core/Math";

const PRECISION = 9;
const CURRENT_DISTANCE = 10;
const VIEW_ANGLE = 30;
const WIDE_VIEW_ANGLE = 60;
const NEAR = 0.1;
const FAR = 1000;
const TALL_ASPECT = 0.5;
const WIDE_ASPECT = 2;
const NEAR_Z_SLANT = 0.1;
const NEAR_Z_DIRECTION: Vector3 = [NEAR_Z_SLANT, 0, 1];
const OBLIQUE_DIRECTION: Vector3 = [2, 1, -1];
const OPPOSITE_X: Vector3 = [-1, 0, 0];
const CENTER: Vector3 = [1, 2, 3];
const UNIT_BOUNDS: [number, number, number, number, number, number] = [-1, 1, -1, 1, -1, 1];
const OFF_CENTER: Vector3 = [1, 1, 1];

vi.setConfig({ testTimeout: 10_000 });

const current: CameraOptions = {
  focal_point: [0, 0, 0],
  view_up: [0, 1, 0],
  position: [0, 0, CURRENT_DISTANCE],
  view_angle: VIEW_ANGLE,
  clipping_range: [NEAR, FAR],
  distance: CURRENT_DISTANCE,
};

describe("look-at camera computation", () => {
  test.each<[string, Vector3, Vector3]>([
    ["+x", [1, 0, 0], [0, 0, 1]],
    ["-x", [-1, 0, 0], [0, 0, 1]],
    ["+y", [0, 1, 0], [0, 0, 1]],
    ["-y", [0, -1, 0], [0, 0, 1]],
    ["+z", [0, 0, 1], [0, 1, 0]],
    ["-z", [0, 0, -1], [0, 1, 0]],
  ])(
    "places the camera on the %s side with the ORIENTATIONS view up",
    (_name, direction, viewUp) => {
      const result = computeLookAtCamera(current, { focalPoint: CENTER, direction, aspect: 1 });

      expect(vectorGap(result.focal_point, CENTER)).toBeCloseTo(0, PRECISION);
      expect(
        vectorGap(cameraOffset(result.position, CENTER), [
          direction[0] * CURRENT_DISTANCE,
          direction[1] * CURRENT_DISTANCE,
          direction[2] * CURRENT_DISTANCE,
        ]),
      ).toBeCloseTo(0, PRECISION);
      expect(vectorGap(result.view_up, viewUp)).toBeCloseTo(0, PRECISION);
      expect(result.distance).toBeCloseTo(CURRENT_DISTANCE, PRECISION);
    },
  );

  test("normalizes an oblique direction and projects +Z for the view up", () => {
    const result = computeLookAtCamera(current, {
      focalPoint: [0, 0, 0],
      direction: [1, 1, 1],
      aspect: 1,
    });

    const unit = 1 / Math.sqrt(3);

    expect(
      vectorGap(result.position, [
        unit * CURRENT_DISTANCE,
        unit * CURRENT_DISTANCE,
        unit * CURRENT_DISTANCE,
      ]),
    ).toBeCloseTo(0, PRECISION);

    const upScale = 1 / Math.hypot(1, 1, 2);

    expect(vectorGap(result.view_up, [-upScale, -upScale, 2 * upScale])).toBeCloseTo(0, PRECISION);
  });

  test("falls back to +Y projected when the direction is near Z", () => {
    const result = computeLookAtCamera(current, {
      focalPoint: [0, 0, 0],
      direction: NEAR_Z_DIRECTION,
      aspect: 1,
    });

    expect(vectorGap(result.view_up, [0, 1, 0])).toBeCloseTo(0, PRECISION);
  });

  test("orthogonalizes a given view up against the direction", () => {
    const result = computeLookAtCamera(current, {
      focalPoint: [0, 0, 0],
      direction: [1, 0, 0],
      viewUp: [1, 1, 0],
      aspect: 1,
    });

    expect(vectorGap(result.view_up, [0, 1, 0])).toBeCloseTo(0, PRECISION);
  });

  test("keeps the current view angle and clipping range", () => {
    const result = computeLookAtCamera(current, {
      focalPoint: [0, 0, 0],
      direction: [1, 0, 0],
      aspect: 1,
    });

    expect(result.view_angle).toBe(VIEW_ANGLE);
    expect(result.clipping_range).toStrictEqual([NEAR, FAR]);
  });

  test("keeps distance equal to |position - focal_point|", () => {
    const result = computeLookAtCamera(current, {
      focalPoint: CENTER,
      direction: OBLIQUE_DIRECTION,
      fitBounds: UNIT_BOUNDS,
      aspect: 1,
    });

    expect(Math.hypot(...cameraOffset(result.position, result.focal_point))).toBeCloseTo(
      result.distance,
      PRECISION,
    );
    expect(dot(result.view_up, cameraOffset(result.position, result.focal_point))).toBeCloseTo(
      0,
      PRECISION,
    );
  });

  test("fits the bounds from a centered focal point", () => {
    const result = computeLookAtCamera(current, {
      focalPoint: [0, 0, 0],
      direction: [0, 0, 1],
      fitBounds: UNIT_BOUNDS,
      aspect: WIDE_ASPECT,
    });

    expect(result.distance).toBeCloseTo(
      Math.sqrt(3) / Math.sin(halfAngleRadians(VIEW_ANGLE)),
      PRECISION,
    );
    expect(vectorGap(result.position, [0, 0, result.distance])).toBeCloseTo(0, PRECISION);
  });

  test("fits the bounds from the farthest corner when the focal point is off center", () => {
    const result = computeLookAtCamera(current, {
      focalPoint: OFF_CENTER,
      direction: [0, 0, 1],
      fitBounds: UNIT_BOUNDS,
      aspect: 1,
    });

    expect(result.distance).toBeCloseTo(
      (2 * Math.sqrt(3)) / Math.sin(halfAngleRadians(VIEW_ANGLE)),
      PRECISION,
    );
  });

  test("uses the horizontal half-angle when the aspect is below 1", () => {
    const result = computeLookAtCamera(current, {
      focalPoint: [0, 0, 0],
      direction: [0, 0, 1],
      fitBounds: UNIT_BOUNDS,
      aspect: TALL_ASPECT,
    });

    const horizontal = Math.atan(Math.tan(halfAngleRadians(VIEW_ANGLE)) * TALL_ASPECT);

    expect(result.distance).toBeCloseTo(Math.sqrt(3) / Math.sin(horizontal), PRECISION);
  });

  test("replaces the view angle and fits with it when viewAngle is given", () => {
    const result = computeLookAtCamera(current, {
      focalPoint: [0, 0, 0],
      direction: [0, 0, 1],
      fitBounds: UNIT_BOUNDS,
      aspect: 1,
      viewAngle: WIDE_VIEW_ANGLE,
    });

    expect(result.view_angle).toBe(WIDE_VIEW_ANGLE);
    expect(result.distance).toBeCloseTo(
      Math.sqrt(3) / Math.sin(halfAngleRadians(WIDE_VIEW_ANGLE)),
      PRECISION,
    );
  });

  test("keeps the current distance when the bounds are a point under the focal point", () => {
    const result = computeLookAtCamera(current, {
      focalPoint: CENTER,
      direction: [0, 0, 1],
      fitBounds: [CENTER[0], CENTER[0], CENTER[1], CENTER[1], CENTER[2], CENTER[2]],
      aspect: 1,
    });

    expect(result.distance).toBe(CURRENT_DISTANCE);
    expect(vectorGap(cameraOffset(result.position, CENTER), [0, 0, CURRENT_DISTANCE])).toBeCloseTo(
      0,
      PRECISION,
    );
  });

  test("does not mutate its inputs", () => {
    const direction: Vector3 = [2, 0, 0];
    const viewUp: Vector3 = [1, 1, 0];
    computeLookAtCamera(current, { focalPoint: CENTER, direction, viewUp, aspect: 1 });

    expect(direction).toStrictEqual([2, 0, 0]);
    expect(viewUp).toStrictEqual([1, 1, 0]);
    expect(CENTER).toStrictEqual([1, 2, 3]);
  });

  test("throws on a zero direction", () => {
    expect(() =>
      computeLookAtCamera(current, { focalPoint: [0, 0, 0], direction: [0, 0, 0], aspect: 1 }),
    ).toThrow(/direction/u);
  });

  test("throws on a view up parallel to the direction", () => {
    expect(() =>
      computeLookAtCamera(current, {
        focalPoint: [0, 0, 0],
        direction: [1, 0, 0],
        viewUp: OPPOSITE_X,
        aspect: 1,
      }),
    ).toThrow(/view up/u);
  });
});
