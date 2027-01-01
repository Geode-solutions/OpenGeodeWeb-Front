// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  DATA_ID,
  FRANCE,
  VIEWER,
  createTopographyMocks,
  drawnOver,
} from "@ogw_tests/unit/helpers/topography_mocks";
import {
  GROUND,
  askedAreas,
  closeViewers,
  moveTo,
  setupFollowedView,
  surfaceOver,
  wait,
} from "@ogw_tests/unit/helpers/topography_view";
import { useHybridDb } from "@ogw_internal/stores/hybrid_viewer/hybrid_db";
import { useTopographyStore } from "@ogw_front/stores/topography";

vi.setConfig({ testTimeout: 10_000 });

// A project of 14 km at Basel, in UTM 32N, and the area the back asks for it
const PROJECT = { x_min: 380_000, y_min: 5_255_000, x_max: 394_000, y_max: 5_269_000 };
const ASKED = { x_min: 373_000, y_min: 5_248_000, x_max: 401_000, y_max: 5_276_000 };
// The only part with heights of the provider that answered
const CORNER = { x_min: 392_600, y_min: 5_267_600, x_max: 401_000, y_max: 5_276_000 };
const MISSING = 0.91;
const HIGH = 20_000;
const WHOLE_VIEW = { x: 387_000, y: 5_262_000, distance: HIGH };
const OTHER_WHOLE_VIEW = { ...WHOLE_VIEW, x: 387_100 };
const THIRD_WHOLE_VIEW = { ...WHOLE_VIEW, x: 387_200 };
const CLOSER = { ...WHOLE_VIEW, distance: 2000 };
const CLOSER_AREA = { x_min: 383_250, y_min: 5_259_000, x_max: 390_750, y_max: 5_265_000 };
const OTHER_SIDE = 256;
// Of the whole area, with the points of any resolution
const SPACING = 200;
const ANOTHER_SIDE = 128;
const MOST_REQUESTS = 3;
const A_MINUTE = 60_000;
const ALMOST_A_MINUTE = 50_000;

const GERMANY = { ...FRANCE, id: "bw_dgm1", name: "BW DGM1", country: "DE" };

describe("a source that did not answer for the whole project", () => {
  let mocks = createTopographyMocks();

  // The provider of most of the area is too late, the other one only has a corner
  function answerPartly(id: string, source: string = GERMANY.id): void {
    mocks.topographyRequest.mockImplementationOnce(async () => {
      await Promise.resolve();
      return {
        ...surfaceOver(id, { bounds: CORNER, margin: false, max_side: OTHER_SIDE }),
        asked_bounds: ASKED,
        source,
        spacing: SPACING,
        missing: MISSING,
        failed_sources: [FRANCE.id],
      };
    });
  }

  function answerWholly(id: string): void {
    mocks.topographyRequest.mockImplementationOnce(async (params) => {
      await Promise.resolve();
      const area = [ASKED, params.bounds][Number(params.margin === false)];
      return {
        ...surfaceOver(id, { ...params, bounds: area, margin: false }),
        source: FRANCE.id,
      };
    });
  }

  // All the ground, from the provider that is not the first one
  function answerFromNeighbour(id: string, failed_sources: string[]): void {
    mocks.topographyRequest.mockImplementationOnce(async (params) => {
      await Promise.resolve();
      return {
        ...surfaceOver(id, { ...params, bounds: ASKED, margin: false }),
        source: GERMANY.id,
        failed_sources,
      };
    });
  }

  async function moveLater(view: Parameters<typeof moveTo>[0]): Promise<void> {
    await wait(A_MINUTE);
    await moveTo(view);
    await wait();
  }

  beforeEach(async () => {
    mocks = createTopographyMocks();
    await setupFollowedView(mocks);
    mocks.providersRequest.mockResolvedValue({ providers: [FRANCE, GERMANY] });
    mocks.topographyRequest.mockReset();
    answerPartly("partial");
    // Its camera rests there once the topography is turned on
    await useTopographyStore().setShown(false);
    useHybridDb(VIEWER)[DATA_ID] = drawnOver(PROJECT);
    await moveTo(WHOLE_VIEW);
    await useTopographyStore().setShown(true);
    await wait();
    await wait();
  });

  afterEach(closeViewers);

  test("is not asked again in the same rest", () => {
    expect(useTopographyStore().layerId).toBe("partial");
    expect(mocks.topographyRequest).toHaveBeenCalledExactlyOnceWith(expect.anything());
  });

  test("the whole area is asked again a minute later, and completes the ground", async () => {
    answerWholly("whole");
    await moveLater(OTHER_WHOLE_VIEW);

    expect(askedAreas(mocks)).toStrictEqual([undefined, undefined]);
    expect(useTopographyStore().shownSurface).toMatchObject({ id: "whole", missing: 0 });
  });

  test("the next rests of the same minute ask nothing", async () => {
    await moveTo(OTHER_WHOLE_VIEW);
    await moveTo(WHOLE_VIEW);
    await wait(ALMOST_A_MINUTE);
    await moveTo(OTHER_WHOLE_VIEW);

    expect(askedAreas(mocks)).toStrictEqual([undefined]);
  });

  test("once it has answered, it is not asked again, even when its answer is not the best one", async () => {
    answerFromNeighbour("neighbour", [FRANCE.id]);
    await moveLater(OTHER_WHOLE_VIEW);

    expect(useTopographyStore().layerId).toBe("neighbour");

    answerFromNeighbour("neighbour-again", []);
    await moveLater(WHOLE_VIEW);

    expect(useTopographyStore().layerId).toBe("neighbour");
    expect(askedAreas(mocks)).toHaveLength(MOST_REQUESTS);

    await moveLater(OTHER_WHOLE_VIEW);
    await moveLater(WHOLE_VIEW);

    expect(askedAreas(mocks)).toHaveLength(MOST_REQUESTS);
  });

  test("when nobody answers, it waits a minute again", async () => {
    mocks.topographyRequest.mockRejectedValueOnce(new Error("502"));
    await moveLater(OTHER_WHOLE_VIEW);
    await moveTo(WHOLE_VIEW);

    expect(askedAreas(mocks)).toStrictEqual([undefined, undefined]);

    answerWholly("whole");
    await moveLater(THIRD_WHOLE_VIEW);

    expect(askedAreas(mocks)).toHaveLength(MOST_REQUESTS);
    expect(useTopographyStore().layerId).toBe("whole");
  });

  test("the whole area is asked again once the eye is turned on again", async () => {
    answerWholly("whole");
    await useTopographyStore().setShown(false);
    await useTopographyStore().setShown(true);
    await wait();

    expect(askedAreas(mocks)).toStrictEqual([undefined, undefined]);
    expect(useTopographyStore().layerId).toBe("whole");
  });

  test("a closer view is asked where the camera looks, not in the corner received", async () => {
    answerWholly("closer");
    await moveTo(CLOSER);

    expect(askedAreas(mocks)).toStrictEqual([undefined, CLOSER_AREA]);
    expect(useTopographyStore().layerId).toBe("closer");
  });

  test("failing again, it is asked once more a minute later", async () => {
    answerPartly("partial-again");
    await moveLater(OTHER_WHOLE_VIEW);
    await moveTo(WHOLE_VIEW);

    expect(useTopographyStore().layerId).toBe("partial");
    expect(askedAreas(mocks)).toStrictEqual([undefined, undefined]);

    answerPartly("partial-at-last");
    await moveLater(THIRD_WHOLE_VIEW);

    expect(askedAreas(mocks)).toHaveLength(MOST_REQUESTS);
  });

  test("the same source, with more of its heights, is taken", async () => {
    answerPartly("french", FRANCE.id);
    await useTopographyStore().setMaxSide(ANOTHER_SIDE);
    await wait();
    answerWholly("whole");
    await moveLater(OTHER_WHOLE_VIEW);

    expect(useTopographyStore().shownSurface).toMatchObject({ id: "whole", source: FRANCE.id });
  });

  test("once the ground is complete, nothing more is asked", async () => {
    answerWholly("whole");
    await moveLater(OTHER_WHOLE_VIEW);
    mocks.topographyRequest.mockClear();
    await moveLater({ ...WHOLE_VIEW, distance: HIGH + GROUND });

    expect(askedAreas(mocks)).toStrictEqual([]);
  });
});
