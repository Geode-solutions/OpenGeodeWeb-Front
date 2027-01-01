// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  DATA_ID,
  FRANCE,
  SURFACE_BOUNDS,
  VIEWER,
  createTopographyMocks,
  drawnOver,
} from "@ogw_tests/unit/helpers/topography_mocks";
import {
  NEAR,
  closeViewers,
  moveTo,
  setupFollowedView,
  surfaceOver,
  wait,
} from "@ogw_tests/unit/helpers/topography_view";
import { UTM } from "@ogw_tests/unit/helpers/crs";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDataStore } from "@ogw_front/stores/data";
import { useHybridDb } from "@ogw_internal/stores/hybrid_viewer/hybrid_db";
import { useTopographyStore } from "@ogw_front/stores/topography";

vi.setConfig({ testTimeout: 10_000 });

const NOT_FOUND = 404;
const BAD_GATEWAY = 502;
const SWISS = { ...FRANCE, id: "swissalti3d", name: "swissALTI3D", country: "CH" };
const REBUILT = 500;
const ELSEWHERE = { distance: NEAR, y: 1500 };

function failure(code: number): Error {
  return Object.assign(new Error("No heights"), {
    data: { code, name: "Failure", description: "No heights" },
  });
}

describe("providers that did not answer", () => {
  let mocks = createTopographyMocks();

  function answerWithout(...failed_sources: string[]): void {
    mocks.topographyRequest.mockImplementationOnce(async (params) => {
      await Promise.resolve();
      return { ...surfaceOver("surface-coarse", params), failed_sources };
    });
  }

  beforeEach(async () => {
    mocks = createTopographyMocks();
    await setupFollowedView(mocks);
    mocks.providersRequest.mockResolvedValue({ providers: [SWISS, FRANCE] });
  });

  afterEach(closeViewers);

  test("their names are told until the next answer", async () => {
    const topographyStore = useTopographyStore();

    expect(topographyStore.unanswered).toBeUndefined();

    answerWithout(SWISS.id);
    await moveTo({ distance: NEAR });

    expect(topographyStore.unanswered).toBe("No answer from swissALTI3D");

    await moveTo(ELSEWHERE);

    expect(topographyStore.unanswered).toBeUndefined();
  });

  test("they are all named", async () => {
    answerWithout(SWISS.id, FRANCE.id);
    await moveTo({ distance: NEAR });

    expect(useTopographyStore().unanswered).toBe("No answer from swissALTI3D, IGN RGE ALTI");
  });

  test.each([
    ["one", [SWISS], "No answer from swissALTI3D"],
    ["several", [SWISS, FRANCE], "No answer from some providers"],
  ])("without any answer of the %s asked, it is told", async (_case, providers, told) => {
    mocks.providersRequest.mockResolvedValue({ providers });
    mocks.topographyRequest.mockRejectedValueOnce(failure(BAD_GATEWAY));
    await moveTo({ distance: NEAR });

    expect(useTopographyStore().unanswered).toBe(told);
  });

  test("a provider without heights there did answer", async () => {
    answerWithout(SWISS.id);
    await moveTo({ distance: NEAR });
    mocks.topographyRequest.mockRejectedValueOnce(failure(NOT_FOUND));
    await moveTo(ELSEWHERE);

    expect(useTopographyStore().unanswered).toBeUndefined();
  });

  test("nothing is told once hidden, nor in another project", async () => {
    const topographyStore = useTopographyStore();
    answerWithout(SWISS.id);
    await moveTo({ distance: NEAR });
    await topographyStore.setShown(false);

    expect(topographyStore.unanswered).toBeUndefined();

    topographyStore.reset();
    mocks.topographyRequest.mockReturnValueOnce(Promise.withResolvers<unknown>().promise);
    void topographyStore.setShown(true);

    expect(topographyStore.unanswered).toBeUndefined();
  });

  test("nothing is told of data that are gone, once others are there", async () => {
    const topographyStore = useTopographyStore();
    answerWithout(SWISS.id);
    await moveTo({ distance: NEAR });
    const hybridDb = useHybridDb(VIEWER);
    Reflect.deleteProperty(hybridDb, DATA_ID);
    await wait(REBUILT);
    mocks.topographyRequest.mockReturnValueOnce(Promise.withResolvers<unknown>().promise);
    hybridDb[DATA_ID] = drawnOver(SURFACE_BOUNDS);
    await wait(REBUILT);

    expect(topographyStore).toMatchObject({ shown: true, loading: true });
    expect(topographyStore.unanswered).toBeUndefined();
  });

  test("nothing is told of the former CRS, while the ground comes in the new one", async () => {
    const topographyStore = useTopographyStore();
    answerWithout(SWISS.id);
    await moveTo({ distance: NEAR });
    mocks.topographyRequest.mockReturnValueOnce(Promise.withResolvers<unknown>().promise);
    await useDataStore().updateItem(DATA_ID, { crs: UTM });
    await wait(REBUILT);
    useCrsStore().projectCrs = UTM;
    await wait(REBUILT);

    expect(topographyStore).toMatchObject({ shown: true, loading: true });
    expect(topographyStore.unanswered).toBeUndefined();
  });
});
