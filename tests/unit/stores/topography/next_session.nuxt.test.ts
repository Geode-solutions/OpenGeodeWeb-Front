// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";
import { getActivePinia } from "pinia";
import { promiseTimeout } from "@vueuse/core";

// Local imports
import {
  DATA_BOUNDS,
  DATA_ID,
  VIEWER,
  createTopographyMocks,
  drawnOver,
} from "@ogw_tests/unit/helpers/topography_mocks";
import { setupTopography, showTopography } from "@ogw_tests/unit/helpers/topography_store";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useHybridDb } from "@ogw_internal/stores/hybrid_viewer/hybrid_db";

vi.setConfig({ testTimeout: 10_000 });

const MORE_THAN_THE_DELAYS = 700;
const FARTHER = { ...DATA_BOUNDS, x_max: 5000 };

// What a test leaves running must not reach the next one
describe("setup of a topography after another one", () => {
  let mocks = createTopographyMocks();

  beforeEach(async () => {
    mocks = createTopographyMocks();
    await setupTopography(mocks);
    await useBasemapStore().rebuild();
    await showTopography();
  });

  test.each([
    [
      "moved",
      (): void => {
        useHybridDb(VIEWER)[DATA_ID] = drawnOver(FARTHER);
      },
    ],
    [
      "removed",
      (): void => {
        Reflect.deleteProperty(useHybridDb(VIEWER), DATA_ID);
      },
    ],
  ])("the updates left by data %s do nothing", async (_change, changeData) => {
    changeData();
    await flushPromises();
    const pinia = await setupTopography(createTopographyMocks());
    vi.clearAllMocks();
    await promiseTimeout(MORE_THAN_THE_DELAYS);
    const isStillActive = getActivePinia() === pinia;
    const { buildRequest, deleteRequest, topographyRequest, viewerRequest } = mocks;

    expect(isStillActive).toBe(true);
    expect(buildRequest).not.toHaveBeenCalled();
    expect(deleteRequest).not.toHaveBeenCalled();
    expect(topographyRequest).not.toHaveBeenCalled();
    expect(viewerRequest).not.toHaveBeenCalled();
  });
});
