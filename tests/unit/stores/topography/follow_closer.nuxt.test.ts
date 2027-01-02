// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { FRANCE, createTopographyMocks } from "@ogw_tests/unit/helpers/topography_mocks";
import {
  NEAR,
  NEAR_AREA,
  askedAreas,
  closeViewers,
  moveTo,
  setupFollowedView,
  surfaceOver,
  wait,
} from "@ogw_tests/unit/helpers/topography_view";
import { useTopographyStore } from "@ogw_front/stores/topography";

vi.setConfig({ testTimeout: 10_000 });

const NEARER = 50;
const FRENCH_SIDE = 1000;
const ITALIAN_SIDE = 1400;
const COARSE_SPACING = 10;
const HALF = 0.5;
const MEDIUM_SIDE = 256;

const ITALY = {
  ...FRANCE,
  id: "ingv_tinitaly",
  name: "INGV TINITALY 1.1",
  country: "IT",
  finest_spacing: COARSE_SPACING,
};

interface Answer {
  source: string;
  spacing: number;
  finest_spacing: number;
  missing: number;
  failed_sources?: string[];
}

const ITALIAN = {
  source: ITALY.id,
  spacing: COARSE_SPACING,
  finest_spacing: COARSE_SPACING,
  missing: 0,
};
const ITALIAN_WITH_A_HOLE = { ...ITALIAN, missing: HALF };
const FRENCH = { source: FRANCE.id, spacing: 1, finest_spacing: 1, missing: 0 };
const FRENCH_WITH_A_HOLE = { ...FRENCH, missing: HALF };

describe("closer views inside a surface at the finest spacing of its provider", () => {
  let mocks = createTopographyMocks();

  // Each surface to come: "first" for the next one, then "second"...
  function answer(...surfaces: Answer[]): void {
    const names = ["first", "second", "third"];
    for (const [index, surface] of surfaces.entries()) {
      mocks.topographyRequest.mockImplementationOnce(async (params) => {
        await Promise.resolve();
        return { ...surfaceOver(names[index] ?? "other", params), ...surface };
      });
    }
  }

  // The whole project has this surface, then closer views are asked
  async function start(surface: Answer): Promise<void> {
    mocks.topographyRequest.mockImplementationOnce(async (params) => {
      await Promise.resolve();
      return { ...surfaceOver("whole", params), ...surface };
    });
    await useTopographyStore().setMaxSide(MEDIUM_SIDE);
    await wait();
    mocks.topographyRequest.mockClear();
    mocks.deleteRequest.mockClear();
  }

  // The providers of each request, in their order
  function askedSources(): unknown[] {
    return mocks.topographyRequest.mock.calls.map(([{ sources }]) => sources);
  }

  beforeEach(async () => {
    mocks = createTopographyMocks();
    await setupFollowedView(mocks);
    mocks.providersRequest.mockResolvedValue({ providers: [FRANCE, ITALY] });
  });

  afterEach(closeViewers);

  test("over its holes, the finer provider is asked", async () => {
    await start(ITALIAN_WITH_A_HOLE);
    answer(FRENCH);
    await moveTo({ distance: NEAR });

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA]);
    expect(askedSources()).toStrictEqual([[FRANCE.id, ITALY.id]]);
    expect(useTopographyStore().layerId).toBe("first");
  });

  test("a complete coarse surface gives way to a finer one", async () => {
    await start(ITALIAN);
    answer(FRENCH);
    await moveTo({ distance: NEAR });

    expect(useTopographyStore().shownSurface).toMatchObject({ id: "first", source: FRANCE.id });
  });

  test("without any better provider, nothing is asked and the next views are followed", async () => {
    mocks.providersRequest.mockResolvedValue({ providers: [ITALY] });
    await start(ITALIAN_WITH_A_HOLE);
    await moveTo({ distance: NEAR });
    mocks.providersRequest.mockResolvedValue({ providers: [] });
    await moveTo({ distance: NEARER });

    expect(askedAreas(mocks)).toStrictEqual([]);

    mocks.providersRequest.mockResolvedValue({ providers: [FRANCE, ITALY] });
    answer(FRENCH);
    await moveTo({ distance: NEAR });

    expect(useTopographyStore().layerId).toBe("first");
  });

  test("a coarser provider is not asked without any hole", async () => {
    await start(FRENCH);
    await moveTo({ distance: NEAR });

    expect(askedAreas(mocks)).toStrictEqual([]);
  });

  test("over a hole, a coarser provider is asked after the one shown", async () => {
    mocks.providersRequest.mockResolvedValue({ providers: [ITALY, FRANCE] });
    await start(FRENCH_WITH_A_HOLE);
    answer(ITALIAN);
    await moveTo({ distance: NEAR });

    expect(askedSources()).toStrictEqual([[FRANCE.id, ITALY.id]]);
    expect(useTopographyStore().layerId).toBe("first");
  });

  test("the same provider answering again is asked once for each view at rest", async () => {
    await start(ITALIAN_WITH_A_HOLE);
    answer(ITALIAN_WITH_A_HOLE, ITALIAN_WITH_A_HOLE);
    await moveTo({ distance: NEAR });
    await wait();
    await wait();

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA]);
    expect(mocks.deleteRequest).toHaveBeenCalledExactlyOnceWith({ id: "first" });

    await moveTo({ distance: NEARER });
    await wait();

    expect(askedAreas(mocks)).toHaveLength(2);
    expect(useTopographyStore().layerId).toBe("whole");
  });

  test("across a border, then wholly on the finer side, then back out", async () => {
    await start(ITALIAN_WITH_A_HOLE);
    answer(ITALIAN_WITH_A_HOLE, FRENCH, ITALIAN_WITH_A_HOLE);
    await moveTo({ distance: NEAR });

    expect(useTopographyStore().layerId).toBe("whole");

    await moveTo({ distance: NEARER });

    expect(useTopographyStore().layerId).toBe("second");

    await moveTo({ distance: NEAR });
    await wait();
    await wait();

    expect(useTopographyStore().layerId).toBe("third");
    expect(askedAreas(mocks)).toHaveLength(["first", "second", "third"].length);
  });

  test("a view is asked again once the eye is turned on again", async () => {
    await start(ITALIAN_WITH_A_HOLE);
    answer(ITALIAN_WITH_A_HOLE, FRENCH);
    await moveTo({ distance: NEAR });
    await useTopographyStore().setShown(false);
    await useTopographyStore().setShown(true);
    await wait();

    expect(useTopographyStore().layerId).toBe("second");
  });

  test("a coarser answer does not replace a surface without any hole", async () => {
    await start({ ...FRENCH, spacing: 2 });
    answer(ITALIAN);
    await moveTo({ distance: NEAR });
    await wait();

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA]);
    expect(useTopographyStore().layerId).toBe("whole");
  });

  test.each([
    ["complete", ITALIAN, { ...FRENCH_WITH_A_HOLE, failed_sources: [ITALY.id] }],
    ["with a hole", FRENCH_WITH_A_HOLE, { ...ITALIAN_WITH_A_HOLE, failed_sources: [FRANCE.id] }],
  ])("a surface %s stays when its provider fails", async (_state, shown, closer) => {
    await start(shown);
    answer(closer);
    await moveTo({ distance: NEAR });
    await wait();

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA]);
    expect(useTopographyStore().layerId).toBe("whole");
    expect(mocks.deleteRequest).toHaveBeenCalledExactlyOnceWith({ id: "first" });
  });

  test("the failure of another provider does not matter", async () => {
    await start(ITALIAN_WITH_A_HOLE);
    answer({ ...FRENCH, failed_sources: ["bev_als_dtm"] });
    await moveTo({ distance: NEAR });

    expect(useTopographyStore().layerId).toBe("first");
  });

  test("a border crossed back and forth asks once at each rest", async () => {
    await start(ITALIAN_WITH_A_HOLE);
    answer(FRENCH_WITH_A_HOLE, ITALIAN, FRENCH_WITH_A_HOLE);
    await moveTo({ distance: NEAR, y: FRENCH_SIDE });
    const french = useTopographyStore().shownSurface?.source;
    await moveTo({ distance: NEAR, y: ITALIAN_SIDE });
    const italian = useTopographyStore().shownSurface?.source;
    await moveTo({ distance: NEAR, y: FRENCH_SIDE });
    await wait();

    expect([french, italian]).toStrictEqual([FRANCE.id, ITALY.id]);
    expect(useTopographyStore().layerId).toBe("third");
    expect(askedAreas(mocks)).toHaveLength(["first", "second", "third"].length);
  });
});
