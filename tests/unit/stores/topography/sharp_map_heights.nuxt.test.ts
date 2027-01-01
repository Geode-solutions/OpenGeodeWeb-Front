// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { VIEWER, createTopographyMocks } from "@ogw_tests/unit/helpers/topography_mocks";
import { closeViewers, showViewer } from "@ogw_tests/unit/helpers/topography_view";
import type { TopographyLayer } from "@ogw_front/stores/topography_helpers/types";
import { mockAs } from "@ogw_tests/utils";
import { moveLocalCamera } from "@ogw_tests/unit/helpers/hybrid_scene";
import { setupTopography } from "@ogw_tests/unit/helpers/topography_store";
import { useDetailView } from "@ogw_front/stores/basemap_helpers/detail_view";

vi.setConfig({ testTimeout: 10_000 });

const WIDTH = 1000;
const HEIGHT = 800;
const SIZE = [WIDTH, HEIGHT] as const;
const AROUND = { x_min: -9000, y_min: -9000, x_max: 9000, y_max: 9000 };
const PROJECT = { x_min: -5000, y_min: -5000, x_max: 5000, y_max: 5000 };
const PART = { x_min: -2000, y_min: -2000, x_max: 3000, y_max: 3000 };
const GROUND = 300;
const FLAT = { lowest: GROUND, highest: GROUND };
const WITH_A_VALLEY = { lowest: -400, highest: GROUND };
// The camera is 200 m above the ground
const ALTITUDE = 500;
const DEEP = -500;
// 800 pixels for the 400 m seen from there
const PIXEL = 0.5;
// Ahead, the bottom of the view goes 1 m further for 3 m down
const AHEAD = 400;
const START_OF_THE_GROUND = 66.67;
// 50 m under the camera
const DATA_ABOVE = 450;
const START_OF_THE_DATA = 16.67;
const CAMERA = { view_up: [0, 1, 0], view_angle: 90 };

function groundOf(...reliefs: TopographyLayer["reliefs"]): TopographyLayer {
  const heights = reliefs[0]?.heights;
  return mockAs<TopographyLayer>({ project: { bounds: PROJECT, heights }, reliefs });
}

describe("the view the sharper map is asked for", () => {
  // The data is under the map, which lies at the top of it
  function currentView(
    ground: TopographyLayer,
    topOfTheData: number,
  ): ReturnType<ReturnType<typeof useDetailView>["currentView"]> {
    const grid = { bounds: AROUND, columns: 1, zoom: 10, z: topOfTheData };
    return useDetailView(VIEWER).currentView(grid, SIZE, ground);
  }

  // Towards x and down
  function lookAhead(): void {
    moveLocalCamera(VIEWER, {
      ...mockAs<object>(CAMERA),
      position: [0, 0, ALTITUDE],
      focal_point: [AHEAD, 0, GROUND],
      view_up: [0, 0, 1],
    });
  }

  beforeEach(async () => {
    await setupTopography(createTopographyMocks());
    showViewer(VIEWER);
  });

  afterEach(closeViewers);

  test("its pixels are the ones of the relief seen, not of a valley elsewhere", () => {
    moveLocalCamera(VIEWER, {
      ...mockAs<object>(CAMERA),
      position: [0, 0, ALTITUDE],
      focal_point: [0, 0, DEEP],
    });
    const ground = groundOf(
      { area: PROJECT, heights: WITH_A_VALLEY },
      { area: PART, heights: FLAT },
    );

    expect(currentView(ground, 0).wanted).toBeCloseTo(PIXEL);
  });

  test("the data above the ground, nearer to the camera, is in it", () => {
    lookAhead();

    expect(
      currentView(groundOf({ area: PROJECT, heights: FLAT }), DATA_ABOVE).visibleArea?.x_min,
    ).toBeCloseTo(START_OF_THE_DATA, 1);
  });

  test("the data under the ground does not change it", () => {
    lookAhead();

    expect(
      currentView(groundOf({ area: PROJECT, heights: FLAT }), 0).visibleArea?.x_min,
    ).toBeCloseTo(START_OF_THE_GROUND, 1);
  });
});
