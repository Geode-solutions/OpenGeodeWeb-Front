// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import { areaSpan, viewArea } from "@ogw_front/utils/globe_area";

const LATITUDES = { south: -18, north: -16 };
const FULL_TURN = 360;
const FIJI = { west: 179, east: -179, ...LATITUDES };

vi.setConfig({ testTimeout: 5000 });

describe("globe area", () => {
  test("keeps a view away from the antimeridian", () => {
    const view = { west: 2, south: 48, east: 3, north: 50 };

    expect(viewArea(view)).toStrictEqual(view);
    expect(areaSpan(view)).toBe(2);
  });

  test.each([
    { west: 179, east: 181 },
    { west: -181, east: -179 },
    { west: -541, east: -539 },
  ])("crosses the antimeridian from $west to $east", (longitudes) => {
    const area = viewArea({ ...longitudes, ...LATITUDES });

    expect(area).toStrictEqual(FIJI);
    expect(areaSpan(area)).toBe(2);
  });

  test("stops at the antimeridian without crossing it", () => {
    expect(viewArea({ west: 178, east: 180, ...LATITUDES })).toMatchObject({
      west: 178,
      east: 180,
    });
    expect(viewArea({ west: 180, east: 182, ...LATITUDES })).toMatchObject({
      west: -180,
      east: -178,
    });
  });

  test.each([
    { west: -180, east: 180 },
    { west: -190, east: 170 },
    { west: -300, east: 100 },
  ])("spans the whole world from $west to $east", (longitudes) => {
    const area = viewArea({ ...longitudes, ...LATITUDES });

    expect(area).toMatchObject({ west: -180, east: 180 });
    expect(areaSpan(area)).toBe(FULL_TURN);
  });
});
