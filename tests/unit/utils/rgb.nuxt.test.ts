import { RGB_MAX, WHITE, fromUnitRgb, rgbOf, toUnitRgb } from "@ogw_front/utils/rgb";
import { describe, expect, test, vi } from "vitest";

const HALF = 0.5;

vi.setConfig({ testTimeout: 10_000 });

describe("rgb", () => {
  test("rgbOf drops the alpha", () => {
    expect(rgbOf({ red: 1, green: 2, blue: 3, alpha: HALF })).toStrictEqual({
      red: 1,
      green: 2,
      blue: 3,
    });
  });

  test("toUnitRgb and fromUnitRgb convert between [0, RGB_MAX] and [0, 1]", () => {
    expect(toUnitRgb(WHITE)).toStrictEqual([1, 1, 1]);
    expect(fromUnitRgb([0, HALF, 1])).toStrictEqual({
      red: 0,
      green: Math.round(HALF * RGB_MAX),
      blue: RGB_MAX,
    });
  });
});
