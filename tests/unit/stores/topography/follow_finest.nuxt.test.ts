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
    answerSpacings([0.9, 1]);
    await moveTo({ distance: NEAR });
    await moveTo({ distance: NEARER });
    await moveTo({ distance: NEAREST });

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA]);
  });

  test("the first surface is already the finest one of a small project", async () => {
    answerSpacings([9.7, 10]);
    await useTopographyStore().setMaxSide(1024);
    await wait();
    mocks.topographyRequest.mockClear();
    await moveTo({ distance: NEAR });

    expect(askedAreas(mocks)).toStrictEqual([]);
  });

  test("above that spacing, a closer view is asked", async () => {
    answerSpacings([1.1, 1], [0.9, 1]);
    await moveTo({ distance: NEAR });
    await moveTo({ distance: NEARER });
    await moveTo({ distance: NEAREST });

    expect(askedAreas(mocks)).toHaveLength(2);
  });

  test("out of that surface, another provider may have finer heights", async () => {
    answerSpacings([9.7, 10], [1.1, 1], [0.9, 1]);
    await moveTo({ distance: NEAR });
    await moveTo({ distance: NEAR, y: ELSEWHERE });

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA, ELSEWHERE_AREA]);

    await moveTo({ distance: NEARER, y: ELSEWHERE });

    expect(askedAreas(mocks)).toHaveLength(3);

    await moveTo({ distance: NEAREST, y: ELSEWHERE });

    expect(askedAreas(mocks)).toHaveLength(3);
  });
});
