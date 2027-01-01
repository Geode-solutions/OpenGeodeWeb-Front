// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  CENTRE,
  FAR,
  GROUND,
  NEAR,
  NEAR_AREA,
  REST,
  askedAreas,
  closeViewers,
  look,
  moveTo,
  openViewer,
  setupFollowedView,
  surfaceOver,
  wait,
} from "@ogw_tests/unit/helpers/topography_view";
import { createTopographyMocks } from "@ogw_tests/unit/helpers/topography_mocks";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTopographyStore } from "@ogw_front/stores/topography";

vi.setConfig({ testTimeout: 10_000 });

const ONE_BEFORE = 1;
const SMALL_TURN = 0.2;
const SMALL_MOVE = 40;
const NEARER = 50;
const NEAREST = 10;
const OTHER_VIEWER = "viewer_2";
const COARSE_SIDE = 128;
const VALLEY = 0;
const SUMMIT = 2000;
const FINEST_SPACING = 1;

describe("topography following the view", () => {
  let mocks = createTopographyMocks();

  beforeEach(async () => {
    mocks = createTopographyMocks();
    await setupFollowedView(mocks);
  });

  afterEach(closeViewers);

  test("zoomed in, the visible part and its margin are asked once", async () => {
    await moveTo({ distance: NEAR });
    await wait();

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA]);
    expect(useTopographyStore().shownSurface).toMatchObject({ id: "surface-2" });
    expect(mocks.deleteRequest).toHaveBeenCalledExactlyOnceWith({ id: "surface-1" });
  });

  test("the camera must rest for a second", async () => {
    look({ distance: NEAR });
    await wait(REST - ONE_BEFORE);

    expect(askedAreas(mocks)).toStrictEqual([]);

    look({ distance: NEAR + 1 });
    await wait(REST - ONE_BEFORE);

    expect(askedAreas(mocks)).toStrictEqual([]);

    await wait(ONE_BEFORE);

    expect(askedAreas(mocks)).toHaveLength(1);
  });

  test("nothing is asked while the mouse still holds the camera", async () => {
    const hybridViewerStore = useHybridViewerStore("viewer_1");
    hybridViewerStore.is_moving = true;
    await moveTo({ distance: NEAR });

    expect(askedAreas(mocks)).toStrictEqual([]);

    hybridViewerStore.is_moving = false;
    await wait();

    expect(askedAreas(mocks)).toHaveLength(1);
  });

  test("small moves, turns and zooms ask nothing", async () => {
    await moveTo({ distance: NEAR });
    mocks.topographyRequest.mockClear();
    await moveTo({ distance: NEAR, x: CENTRE.x + SMALL_MOVE });
    await moveTo({ distance: NEAR, turn: SMALL_TURN });
    await moveTo({ distance: NEAR - SMALL_MOVE });

    expect(askedAreas(mocks)).toStrictEqual([]);
  });

  test("moved out of the surface, the new part is asked", async () => {
    await moveTo({ distance: NEAR });
    await moveTo({ distance: NEAR, y: 1500 });

    expect(askedAreas(mocks)).toStrictEqual([
      NEAR_AREA,
      { ...NEAR_AREA, y_min: 1200, y_max: 1800 },
    ]);
  });

  test("back to the whole area, its surface is asked as at first", async () => {
    await moveTo({ distance: NEAR });
    await moveTo({ distance: FAR });

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA, undefined]);
  });

  test("another resolution is asked for the part shown only", async () => {
    await moveTo({ distance: NEAR });
    await useTopographyStore().setMaxSide(COARSE_SIDE);
    await wait();

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA, NEAR_AREA]);
    expect(mocks.topographyRequest).toHaveBeenLastCalledWith(
      expect.objectContaining({ max_side: COARSE_SIDE }),
    );
  });

  test("hidden, it follows nothing, then shown again it shows the view", async () => {
    const topographyStore = useTopographyStore();
    await topographyStore.setShown(false);
    await moveTo({ distance: NEAR });

    expect(askedAreas(mocks)).toStrictEqual([]);

    await topographyStore.setShown(true);
    await wait();

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA]);
  });

  test("it follows the last viewer moved", async () => {
    openViewer(OTHER_VIEWER);
    await wait();
    await moveTo({ distance: NEAR }, OTHER_VIEWER);

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA]);

    await moveTo({ distance: FAR + 1 });

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA, undefined]);
  });

  test("the camera is not moved", async () => {
    await moveTo({ distance: NEAR });

    expect(useHybridViewerStore("viewer_1").camera_options).toMatchObject({
      position: [CENTRE.x, CENTRE.y, GROUND + NEAR],
      focal_point: [CENTRE.x, CENTRE.y, GROUND],
    });
  });

  test("the finest heights reached, a closer view asks nothing more", async () => {
    mocks.topographyRequest.mockImplementation(async (params) => {
      await Promise.resolve();
      return { ...surfaceOver("surface-finest", params), spacing: FINEST_SPACING };
    });
    await moveTo({ distance: NEAR });
    await moveTo({ distance: NEARER });

    expect(askedAreas(mocks)).toHaveLength(2);

    await moveTo({ distance: NEAREST });

    expect(askedAreas(mocks)).toHaveLength(2);
  });
});

describe("topography following the view over a relief", () => {
  afterEach(closeViewers);

  // The camera is over a flat valley, 200 m above its ground but lower than the summits
  test("the view is found again with the heights of each new surface", async () => {
    const mocks = createTopographyMocks();
    const topographyStore = await setupFollowedView(mocks);
    mocks.topographyRequest.mockImplementationOnce(async (params) => {
      await Promise.resolve();
      return surfaceOver("surface-relief", params, { lowest: VALLEY, highest: SUMMIT });
    });
    await topographyStore.setMaxSide(COARSE_SIDE);
    mocks.topographyRequest.mockClear();
    await moveTo({ distance: NEAR });
    await wait();

    // First what may be seen down to the valley, then what is seen of the ground found there
    expect(askedAreas(mocks)).toHaveLength(2);
    expect(askedAreas(mocks).at(-1)).toStrictEqual(NEAR_AREA);
  });
});
