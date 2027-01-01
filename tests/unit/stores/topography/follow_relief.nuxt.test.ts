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
  depthOf,
  moveTo,
  setupFollowedView,
  surfaceOver,
  wait,
} from "@ogw_tests/unit/helpers/topography_view";
import {
  DATA_BOUNDS,
  VIEWER,
  createTopographyMocks,
} from "@ogw_tests/unit/helpers/topography_mocks";
import type { MapBounds } from "@ogw_front/utils/visible_map_area";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTopographyStore } from "@ogw_front/stores/topography";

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
const OTHER_SIDE = 256;
const HALF = 0.5;
const SMALL_MOVE = 5;
const TWICE = 2;

function groundOf({ y_min, y_max }: MapBounds): typeof SUMMIT {
  if (y_max - y_min >= DATA_BOUNDS.y_max) {
    return { lowest: VALLEY.lowest, highest: SUMMIT.highest };
  }
  return [VALLEY, SUMMIT][Number((y_min + y_max) / 2 > FOOT)] ?? VALLEY;
}

describe("topography following the view between a summit and a valley", () => {
  let mocks = createTopographyMocks();

  beforeEach(async () => {
    mocks = createTopographyMocks();
    const topographyStore = await setupFollowedView(mocks);
    answerSurfaces(mocks, groundOf);
    await topographyStore.setMaxSide(OTHER_SIDE);
    await wait();
    mocks.topographyRequest.mockClear();
  });

  afterEach(closeViewers);

  test("from the summit to the valley, what the view needs is asked at once", async () => {
    await moveTo(OVER_SUMMIT);
    await wait();
    mocks.topographyRequest.mockClear();
    await moveTo(OVER_VALLEY);
    await wait();

    expect(askedAreas(mocks)).toStrictEqual([{ ...WIDE, y_min: 6, y_max: 794 }]);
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

  // Each surface has holes, and tells that the ground is lower than thought
  test("there are three at most, whatever the heights", async () => {
    const topographyStore = useTopographyStore();
    mocks.topographyRequest.mockImplementationOnce(async (params) => {
      await Promise.resolve();
      return surfaceOver("surface-with-holes", params, { missing: HALF });
    });
    await topographyStore.setMaxSide(OTHER_SIDE);
    await wait();
    answerSurfaces(mocks, (_bounds, count) => ({ lowest: depthOf(count), missing: HALF }));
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

function sideOf(area: Record<string, number> | undefined): number {
  const { y_min = 0, y_max = Infinity } = area ?? {};
  return y_max - y_min;
}

// As at Nancy with the heights drawn three times higher: the camera is lower than the ground of what it sees
describe("a view among a relief drawn higher", () => {
  const HIGHER = 3;
  const PROJECT_GROUND = { lowest: 186, highest: 418 };
  const FIRST_GROUND = { lowest: 229, highest: 386 };
  const NEAR_GROUND = { lowest: 312, highest: 373 };
  // Above the lowest ground, and under the one of the near part
  const CAMERA_Z = 727;
  const CAMERA = { y: 100, distance: CAMERA_Z - GROUND, angle: 30 };
  let mocks = createTopographyMocks();

  beforeEach(async () => {
    mocks = createTopographyMocks();
    const topographyStore = await setupFollowedView(mocks);
    const grounds = [PROJECT_GROUND, FIRST_GROUND, NEAR_GROUND];
    answerSurfaces(mocks, (_bounds, count) => grounds[count - 1] ?? NEAR_GROUND);
    await topographyStore.setMaxSide(OTHER_SIDE);
    useHybridViewerStore(VIEWER).zScale = HIGHER;
    await wait();
    mocks.topographyRequest.mockClear();
  });

  afterEach(closeViewers);

  test("an answer never makes the ground coarser in the same rest", async () => {
    await moveTo(CAMERA);
    await wait();
    await wait();
    const sides = askedAreas(mocks).map((area) => sideOf(area));

    expect(sides.length).toBeGreaterThan(0);
    expect(sides).toStrictEqual(sides.toSorted((one, other) => other - one));
    expect(sides).not.toContain(Infinity);
  });
});
