// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  GROUND,
  NEAR,
  closeViewers,
  moveTo,
  setupFollowedView,
  wait,
} from "@ogw_tests/unit/helpers/topography_view";
import { VIEWER, createTopographyMocks } from "@ogw_tests/unit/helpers/topography_mocks";
import { mockAs } from "@ogw_tests/utils";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTopographyStore } from "@ogw_front/stores/topography";

vi.setConfig({ testTimeout: 10_000 });

const SCALE = 2;
const AROUND = { x_min: -5000, y_min: -5000, x_max: 5000, y_max: 5000 };
const GRID = { rows: 1, maps: [{ map: "satellite" }], failed_maps: [] };
const BASE = { ...GRID, columns: 1, id: "basemap-1", zoom: 10, bounds: AROUND };
// The ground is 300 m high, and the top of the data 400 m: 200 m above the first, the camera sees 500 m x 400 m of it
const GROUND_AREA = { x_min: 250, y_min: 800, x_max: 750, y_max: 1200 };
// Elsewhere, 100 m above the top of the data
const DATA_TOP_AREA = { x_min: -125, y_min: 900, x_max: 125, y_max: 1100 };

describe("the sharper map of the ground", () => {
  let mocks = createTopographyMocks();

  // The areas of the sharper maps asked, to the metre
  function sharpAreas(): Record<string, number>[] {
    return mocks.buildRequest.mock.calls
      .filter(([{ margin }]) => margin === false)
      .map(([{ bounds }]) =>
        Object.fromEntries(
          Object.entries(mockAs<Record<string, number>>(bounds)).map(([side, value]) => [
            side,
            Math.round(value),
          ]),
        ),
      );
  }

  beforeEach(async () => {
    mocks = createTopographyMocks();
    let count = 0;
    mocks.buildRequest.mockReset();
    mocks.buildRequest.mockResolvedValueOnce(BASE).mockImplementation(async ({ bounds }) => {
      await Promise.resolve();
      count += 1;
      return { ...GRID, columns: 4, id: `detail-${count}`, zoom: 18, bounds };
    });
    await setupFollowedView(mocks);
    await useBasemapStore().rebuild();
  });

  afterEach(() => {
    // The viewer is the same one in the next test
    useHybridViewerStore(VIEWER).zScale = 1;
    closeViewers();
  });

  test("is the one of the ground seen, and not of the top of the data", async () => {
    await moveTo({ distance: NEAR });
    await wait();

    expect(sharpAreas()).toStrictEqual([GROUND_AREA]);
  });

  test("is the one of the ground stretched by the Z scaling", async () => {
    useHybridViewerStore(VIEWER).zScale = SCALE;
    await moveTo({ distance: GROUND + NEAR });
    await wait();

    expect(sharpAreas()).toStrictEqual([GROUND_AREA]);
  });

  test("is asked again when only the Z scaling changes", async () => {
    await moveTo({ distance: GROUND + NEAR });
    useHybridViewerStore(VIEWER).zScale = SCALE;
    await wait();

    expect(sharpAreas()).toHaveLength(2);
    expect(sharpAreas().at(-1)).toStrictEqual(GROUND_AREA);
  });

  test("is the one of the top of the data once the ground is hidden", async () => {
    await moveTo({ distance: NEAR });
    await wait();
    await useTopographyStore().setShown(false);
    await moveTo({ distance: NEAR, x: 0 });

    expect(sharpAreas()).toStrictEqual([GROUND_AREA, DATA_TOP_AREA]);
  });
});
