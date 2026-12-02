// oxlint-disable no-magic-numbers
// Third party imports
import { describe, expect, test } from "vitest";

// Local imports
import { createClippingPlane, followsSceneCenter } from "@ogw_front/utils/clipping_planes";

const CENTER = [11_844.5, 13_304.25, 2936.4];
const CUSTOM_ORIGIN = [11_800, 13_300, 2900];
const BELOW_THRESHOLD = 1e-5;
const NORMAL_X = [1, 0, 0];

describe("clipping planes follow the scene center", () => {
  test("a plane without origin follows the scene center", () => {
    expect(followsSceneCenter(createClippingPlane(1, undefined, NORMAL_X))).toBe(true);
  });

  test("a plane placed at the scene center follows it", () => {
    const plane = createClippingPlane(1, [...CENTER], NORMAL_X);

    expect(followsSceneCenter(plane)).toBe(true);

    plane.origin = CENTER.map((value) => value + BELOW_THRESHOLD);

    expect(followsSceneCenter(plane)).toBe(true);
  });

  test("a plane moved in its origin inputs keeps its origin", () => {
    const plane = createClippingPlane(1, [...CENTER], NORMAL_X);
    // The origin inputs edit the coordinates in place
    for (const [axis, value] of CUSTOM_ORIGIN.entries()) {
      plane.origin?.splice(axis, 1, value);
    }

    expect(followsSceneCenter(plane)).toBe(false);
  });

  test("a plane never placed at a scene center keeps its origin", () => {
    expect(followsSceneCenter({ origin: CUSTOM_ORIGIN, sceneCenter: undefined })).toBe(false);
  });
});
