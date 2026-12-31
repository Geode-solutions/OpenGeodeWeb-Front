// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { BOUNDS, chosenArea } from "@ogw_tests/unit/helpers/chosen_area";
import {
  buildResponse,
  createBasemapMocks,
  setupBasemapStore,
} from "@ogw_tests/unit/helpers/basemap_store";
import type { MapStyle } from "@ogw_front/stores/basemap";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

vi.setConfig({ testTimeout: 10_000 });

const REBUILD_DELAY = 500;
const NOT_FOUND = 404;
const BAD_GATEWAY = 502;
const NO_GEOLOGY = "No geological map here";
const OTHER_BOUNDS = { ...BOUNDS, x_min: 430_000 };

function builtMaps(id: string, map: MapStyle): Record<string, unknown> {
  return { ...buildResponse(id), maps: [{ map, sources: [map] }] };
}

function failure(code: number): Error {
  return Object.assign(new Error("No map"), {
    data: { code, name: "Failure", description: "No map" },
  });
}

function feedbacks(): { type: string; description: string | undefined }[] {
  return useFeedbackStore().feedbacks.map(({ type, description }) => ({ type, description }));
}

describe("basemap store with the geology alone", () => {
  let mocks = createBasemapMocks();

  // The satellite map of the area is shown
  async function setup(): Promise<ReturnType<typeof setupBasemapStore>> {
    const store = setupBasemapStore(mocks);
    setDataItems([]);
    await nextTick();
    useCrsStore().setChosenArea(chosenArea());
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);
    return store;
  }

  beforeEach(() => {
    vi.useFakeTimers();
    mocks = createBasemapMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("a place without geology warns, and shows no map as if it were its geology", async () => {
    const store = await setup();
    mocks.backRequest.mockRejectedValue(failure(NOT_FOUND));
    await store.setMaps(["geology"]);

    expect(feedbacks()).toStrictEqual([{ type: "warning", description: NO_GEOLOGY }]);
    expect(store.maps).toStrictEqual(["geology"]);
    expect(store.basemapId).toBeUndefined();
    expect(mocks.deregisterObject).toHaveBeenCalledExactlyOnceWith("basemap-1");
  });

  test("the geology comes by itself at a place that has one", async () => {
    const store = await setup();
    mocks.backRequest.mockRejectedValue(failure(NOT_FOUND));
    await store.setMaps(["geology"]);
    mocks.backRequest.mockResolvedValue(builtMaps("basemap-2", "geology"));
    useCrsStore().setChosenArea({ ...chosenArea(), bounds: OTHER_BOUNDS });
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);

    expect(store.basemapId).toBe("basemap-2");
    expect(store.maps).toStrictEqual(["geology"]);
  });

  test("a failed download of the geology is an error, and hides the maps", async () => {
    const store = await setup();
    mocks.backRequest.mockRejectedValue(failure(BAD_GATEWAY));
    await store.setMaps(["geology"]);

    expect(feedbacks()).toStrictEqual([{ type: "error", description: "No map" }]);
    expect(store.maps).toStrictEqual([]);
  });

  test("a place without any of several maps hides them", async () => {
    const store = await setup();
    mocks.backRequest.mockRejectedValue(failure(NOT_FOUND));
    await store.setMaps(["satellite", "geology"]);

    expect(store.maps).toStrictEqual([]);
    expect(store.basemapId).toBeUndefined();
  });

  test("the answer of an older build does not warn", async () => {
    const store = await setup();
    const answer = Promise.withResolvers<unknown>();
    mocks.backRequest.mockReturnValueOnce(answer.promise);
    const older = store.setMaps(["geology"]);
    mocks.backRequest.mockResolvedValue(builtMaps("basemap-2", "plan"));
    await store.setMaps(["plan"]);
    answer.reject(failure(NOT_FOUND));
    await older;

    expect(feedbacks()).toStrictEqual([]);
    expect(store.basemapId).toBe("basemap-2");
  });
});
