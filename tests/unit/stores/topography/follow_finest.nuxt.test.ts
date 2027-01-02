// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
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
import { createTopographyMocks } from "@ogw_tests/unit/helpers/topography_mocks";
import { useTopographyStore } from "@ogw_front/stores/topography";

vi.setConfig({ testTimeout: 10_000 });

const NEARER = 50;
const NEAREST = 10;
const ELSEWHERE = 1500;
const ELSEWHERE_AREA = { ...NEAR_AREA, y_min: 1200, y_max: 1800 };

const UNDER_A_METRE = 0.9;
const OVER_A_METRE = 1.1;
const TEN_METRES = 10;
// The spacing of a surface, then the finest one of its provider
const FINEST = [UNDER_A_METRE, 1] as const;
const ALMOST_FINEST = [OVER_A_METRE, 1] as const;
const FINEST_OF_A_COARSE_ONE = [TEN_METRES, TEN_METRES] as const;
const FINE_SIDE = 1024;
const AND_A_CLOSER_ONE = 3;

describe("topography following the view with the heights its provider has", () => {
  let mocks = createTopographyMocks();

  // Each surface to come, by its spacing and the finest one of its provider, in metres
  function answerSpacings(...spacings: (readonly [number, number])[]): void {
    for (const [index, [spacing, finest_spacing]] of spacings.entries()) {
      mocks.topographyRequest.mockImplementationOnce(async (params) => {
        await Promise.resolve();
        return { ...surfaceOver(`surface-of-${index}`, params), spacing, finest_spacing };
      });
    }
  }

  beforeEach(async () => {
    mocks = createTopographyMocks();
    await setupFollowedView(mocks);
  });

  afterEach(closeViewers);

  test("at the finest spacing of the provider, closer views ask nothing", async () => {
    answerSpacings(FINEST);
    await moveTo({ distance: NEAR });
    await moveTo({ distance: NEARER });
    await moveTo({ distance: NEAREST });

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA]);
  });

  test("the first surface is already the finest one of a small project", async () => {
    answerSpacings(FINEST_OF_A_COARSE_ONE);
    await useTopographyStore().setMaxSide(FINE_SIDE);
    await wait();
    mocks.topographyRequest.mockClear();
    await moveTo({ distance: NEAR });

    expect(askedAreas(mocks)).toStrictEqual([]);
  });

  test("above that spacing, a closer view is asked", async () => {
    answerSpacings(ALMOST_FINEST, FINEST);
    await moveTo({ distance: NEAR });
    await moveTo({ distance: NEARER });
    await moveTo({ distance: NEAREST });

    expect(askedAreas(mocks)).toHaveLength(2);
  });

  test("out of that surface, another provider may have finer heights", async () => {
    answerSpacings(FINEST_OF_A_COARSE_ONE, ALMOST_FINEST, FINEST);
    await moveTo({ distance: NEAR });
    await moveTo({ distance: NEAR, y: ELSEWHERE });

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA, ELSEWHERE_AREA]);

    await moveTo({ distance: NEARER, y: ELSEWHERE });

    expect(askedAreas(mocks)).toHaveLength(AND_A_CLOSER_ONE);

    await moveTo({ distance: NEAREST, y: ELSEWHERE });

    expect(askedAreas(mocks)).toHaveLength(AND_A_CLOSER_ONE);
  });
});
