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
import { createTopographyMocks, refuseViewers } from "@ogw_tests/unit/helpers/topography_mocks";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { useTopographyStore } from "@ogw_front/stores/topography";

vi.setConfig({ testTimeout: 10_000 });

const NOT_FOUND = 404;
const BAD_GATEWAY = 502;
const OTHER_SIDE = 256;
const ELSEWHERE = { distance: NEAR, y: 1500 };
const ELSEWHERE_AREA = { ...NEAR_AREA, y_min: 1200, y_max: 1800 };

function failure(code: number): Error {
  return Object.assign(new Error("No heights"), {
    data: { code, name: "Failure", description: "No heights" },
  });
}

function feedbacks(): (string | undefined)[] {
  return useFeedbackStore().feedbacks.map(({ description }) => description);
}

describe("failures of a topography following the view", () => {
  let mocks = createTopographyMocks();

  beforeEach(async () => {
    mocks = createTopographyMocks();
    await setupFollowedView(mocks);
  });

  afterEach(closeViewers);

  test.each([["nothing there", NOT_FOUND] as const, ["a failure", BAD_GATEWAY] as const])(
    "%s, inside the surface: nothing is said and the next view is followed",
    async (_case, code) => {
      const topographyStore = useTopographyStore();
      mocks.topographyRequest.mockRejectedValueOnce(failure(code));
      await moveTo({ distance: NEAR });
      await wait();
      await wait();

      expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA]);
      expect(feedbacks()).toStrictEqual([]);
      expect(topographyStore).toMatchObject({ shown: true, loading: false, layerId: "surface-1" });

      await moveTo(ELSEWHERE);

      expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA, ELSEWHERE_AREA]);
      expect(topographyStore.layerId).toBe("surface-2");
    },
  );

  test("the list of the providers fails inside the surface: the same", async () => {
    mocks.providersRequest.mockRejectedValueOnce(failure(BAD_GATEWAY));
    await moveTo({ distance: NEAR });
    await moveTo(ELSEWHERE);

    expect(askedAreas(mocks)).toStrictEqual([ELSEWHERE_AREA]);
    expect(feedbacks()).toStrictEqual([]);
  });

  test("nothing there, out of the surface: the same", async () => {
    const topographyStore = useTopographyStore();
    await moveTo({ distance: NEAR });
    mocks.topographyRequest.mockRejectedValueOnce(failure(NOT_FOUND));
    await moveTo(ELSEWHERE);
    await wait();

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA, ELSEWHERE_AREA]);
    expect(feedbacks()).toStrictEqual([]);
    expect(topographyStore).toMatchObject({ shown: true, loading: false, layerId: "surface-2" });

    await moveTo({ distance: NEAR, y: 400 });

    expect(topographyStore.layerId).toBe("surface-3");
  });

  test("a failure out of the surface is told once, and nothing follows", async () => {
    await moveTo({ distance: NEAR });
    mocks.topographyRequest.mockRejectedValueOnce(failure(BAD_GATEWAY));
    await moveTo(ELSEWHERE);
    await moveTo({ distance: NEAR, y: 400 });

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA, ELSEWHERE_AREA]);
    expect(feedbacks()).toStrictEqual(["No heights"]);
    expect(useTopographyStore()).toMatchObject({ shown: true, layerId: "surface-2" });
  });

  test.each([
    [
      "refused by the viewer",
      (): void => {
        refuseViewers(mocks, "register", () => true);
      },
      0,
    ],
    [
      "whose light file cannot be read",
      (): void => {
        mocks.topographyRequest.mockImplementation(async (params) => {
          await Promise.resolve();
          return { ...surfaceOver("surface-broken", params), binary_light_viewable: "%" };
        });
      },
      1,
    ],
  ])("a surface %s is not downloaded again at each rest", async (_case, breakSurface, told) => {
    breakSurface();
    await moveTo({ distance: NEAR });
    await moveTo(ELSEWHERE);
    await moveTo({ distance: NEAR, y: 400 });

    // The viewer tells its refusals itself
    expect(feedbacks()).toHaveLength(told);
    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA]);
    expect(useTopographyStore()).toMatchObject({ shown: true, layerId: "surface-1" });
  });

  test("nothing there, asked by the user, is told", async () => {
    const topographyStore = useTopographyStore();
    await topographyStore.setShown(false);
    await topographyStore.setMaxSide(OTHER_SIDE);
    mocks.topographyRequest.mockRejectedValueOnce(failure(NOT_FOUND));
    await topographyStore.setShown(true);

    expect(feedbacks()).toStrictEqual(["No heights"]);
    expect(topographyStore.shown).toBe(false);
  });
});
