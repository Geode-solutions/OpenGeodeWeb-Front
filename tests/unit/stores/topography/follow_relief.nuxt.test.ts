// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  CENTRE,
  GROUND,
  NEAR,
  NEAR_AREA,
  answerSurfaces,
  askedAreas,
  closeViewers,
  moveTo,
  setupFollowedView,
  wait,
} from "@ogw_tests/unit/helpers/topography_view";
import { VIEWER, createTopographyMocks } from "@ogw_tests/unit/helpers/topography_mocks";
import type { MapBounds } from "@ogw_front/utils/visible_map_area";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

vi.setConfig({ testTimeout: 10_000 });

const SUMMIT = { lowest: 1800, highest: 2000 };
const VALLEY = { lowest: 0, highest: 100 };
// The valley is south of this line, the summit north of it
const FOOT = 1000;
const CAMERA_HEIGHT = 3000;
// From there, with a narrow angle: 262 m x 210 m of the summit are seen, or 656 m x 525 m of the valley
const HIGH = { distance: CAMERA_HEIGHT - GROUND, angle: 10 };
const OVER_SUMMIT = { ...HIGH, y: 1600 };
const OVER_VALLEY = { ...HIGH, y: 400 };
// What is asked there, with the heights of the summit or of the valley
const NARROW = { x_min: 303, x_max: 697 };
const WIDE = { x_min: 8, x_max: 992 };

const MOST_REQUESTS = 3;
const ABYSS = -6000;
// More than the limit, but not without end: a view asked forever fails the test instead of blocking it
const WRONG_HEIGHTS = [ABYSS, GROUND, ABYSS, GROUND, ABYSS, GROUND, ABYSS, GROUND];
const SMALL_MOVE = 5;
const TWICE = 2;

function groundOf({ y_min, y_max }: MapBounds): typeof SUMMIT {
  return [VALLEY, SUMMIT][Number((y_min + y_max) / 2 > FOOT)] ?? VALLEY;
}

describe("topography following the view between a summit and a valley", () => {
  let mocks = createTopographyMocks();

  beforeEach(async () => {
    mocks = createTopographyMocks();
    await setupFollowedView(mocks);
    answerSurfaces(mocks, groundOf);
  });

  afterEach(closeViewers);

  test("from the summit to the valley, the surface ends up covering the screen", async () => {
    await moveTo(OVER_SUMMIT);
    await wait();
    mocks.topographyRequest.mockClear();
    await moveTo(OVER_VALLEY);
    await wait();

    expect(askedAreas(mocks)).toStrictEqual([
      { ...NARROW, y_min: 243, y_max: 557 },
      { ...WIDE, y_min: 6, y_max: 794 },
    ]);
  });

  test("from the valley to the summit, the surface ends up as fine as it can be", async () => {
    await moveTo(OVER_VALLEY);
    await wait();
    mocks.topographyRequest.mockClear();
    await moveTo(OVER_SUMMIT);
    await wait();

    expect(askedAreas(mocks)).toStrictEqual([
      { ...WIDE, y_min: 1206, y_max: 1994 },
      { ...NARROW, y_min: 1443, y_max: 1757 },
    ]);
  });
});

describe("requests of one view", () => {
  let mocks = createTopographyMocks();

  beforeEach(async () => {
    mocks = createTopographyMocks();
    await setupFollowedView(mocks);
  });

  afterEach(closeViewers);

  // Each surface tells heights that make the next one wrong
  test("there are three at most, whatever the heights", async () => {
    answerSurfaces(mocks, (_bounds, count) => ({ lowest: WRONG_HEIGHTS[count - 1] }));
    await moveTo(HIGH);
    await wait();
    await wait();

    expect(askedAreas(mocks)).toHaveLength(MOST_REQUESTS);

    await moveTo({ ...HIGH, x: CENTRE.x + SMALL_MOVE });
    await wait();
    await wait();

    expect(askedAreas(mocks).length).toBeGreaterThan(MOST_REQUESTS);
    expect(askedAreas(mocks).length).toBeLessThanOrEqual(MOST_REQUESTS + MOST_REQUESTS);
  });

  test("the view is the one of the ground with the vertical scale", async () => {
    useHybridViewerStore(VIEWER).zScale = TWICE;
    await wait();
    mocks.topographyRequest.mockClear();
    // As high above the scaled ground as a near view
    await moveTo({ distance: GROUND + NEAR });

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA]);
  });
});
