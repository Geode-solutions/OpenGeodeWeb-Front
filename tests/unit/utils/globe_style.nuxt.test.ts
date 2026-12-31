// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import { globeStyle, unrollPolygon } from "@ogw_front/utils/globe_style";

vi.setConfig({ testTimeout: 5000 });

const COLOR = "#aabbcc";
const MAX_ZOOM = 14;
// Longitudes, and the latitude of the pole, in degrees
const WEST = -180;
const EAST = 180;
const QUARTER = 90;
const TURN = 360;
const SOUTH_POLE = -90;

function layerIds(style: ReturnType<typeof globeStyle>): string[] {
  return style.layers.map((layer) => layer.id);
}

describe("land outline", () => {
  test("goes on past the antimeridian instead of around the world", () => {
    const island = [
      [WEST, 1],
      [EAST - 1, 0],
      [EAST - 2, 1],
      [WEST, 1],
    ];

    expect(unrollPolygon([island])).toStrictEqual([
      [
        [WEST, 1],
        [WEST - 1, 0],
        [WEST - 2, 1],
        [WEST, 1],
      ],
    ]);
  });

  test("closes Antarctica through the pole", () => {
    const coast = [
      [WEST, 0],
      [QUARTER, 1],
      [0, 1],
      [-QUARTER, 1],
      [WEST, 0],
    ];

    expect(unrollPolygon([coast])).toStrictEqual([
      [
        [WEST, 0],
        [QUARTER - TURN, 1],
        [-TURN, 1],
        [-QUARTER - TURN, 1],
        [WEST - TURN, 0],
        [WEST - TURN, SOUTH_POLE],
        [WEST, SOUTH_POLE],
        [WEST, 0],
      ],
    ]);
  });

  test("keeps the Caspian Sea in Eurasia", () => {
    const eurasia = [
      [WEST, 0],
      [EAST - 1, 4],
      [QUARTER, 4],
      [0, 0],
      [QUARTER, 0],
      [WEST, 0],
    ];
    const caspian = [
      [2, 1],
      [3, 2],
      [2, 2],
      [2, 1],
    ];

    expect(unrollPolygon([eurasia, caspian])[1]).toStrictEqual([
      [2 - TURN, 1],
      [3 - TURN, 2],
      [2 - TURN, 2],
      [2 - TURN, 1],
    ]);
  });
});

describe("globe style", () => {
  test("shows the land under the imagery, on a globe", () => {
    const style = globeStyle(COLOR, MAX_ZOOM);

    expect(style.projection).toStrictEqual({ type: "globe" });
    expect(layerIds(style)).toStrictEqual(["water", "land", "imagery"]);
    expect(style.sources.imagery).toMatchObject({
      type: "raster",
      tiles: ["globe://{z}/{x}/{y}"],
      maxzoom: MAX_ZOOM,
    });
  });

  test("still shows the land without imagery", () => {
    const style = globeStyle(COLOR);

    expect(layerIds(style)).toStrictEqual(["water", "land"]);
    expect(style.sources.land).toMatchObject({
      type: "geojson",
      data: { type: "FeatureCollection" },
    });
  });

  test("loads nothing from a remote host", () => {
    const style = globeStyle(COLOR, MAX_ZOOM);

    expect(style.sprite).toBeUndefined();
    expect(style.glyphs).toBeUndefined();
    expect(JSON.stringify(style)).not.toContain("http");
  });
});
