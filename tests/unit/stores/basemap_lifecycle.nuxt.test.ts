// oxlint-disable vitest/require-mock-type-parameters, no-magic-numbers
// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  buildResponse,
  createBasemapMocks,
  georeferenced,
  setupBasemapStore,
} from "@ogw_tests/unit/helpers/basemap_store";
import { LAMBERT } from "@ogw_tests/unit/helpers/crs";
import { setDataItems } from "@ogw_tests/unit/stores/data_helpers";

vi.setConfig({ testTimeout: 10_000 });

const OPAQUE = { satellite: 1, plan: 1, geology: 1, routes: 1 };
const UNCROPPED = { satellite: false, plan: false, geology: false, routes: false };
const REBUILD_DELAY = 500;
const ONCE = 1;

describe("basemap store lifecycle", () => {
  let mocks = createBasemapMocks();
  let { backRequest, deleteRequest, viewerRequest, registerObject, deregisterObject } = mocks;

  beforeEach(() => {
    vi.useFakeTimers();
    mocks = createBasemapMocks();
    ({ backRequest, deleteRequest, viewerRequest, registerObject, deregisterObject } = mocks);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("a failed apply removes the new basemap and goes back to none", async () => {
    const store = setupBasemapStore(mocks);
    viewerRequest.mockRejectedValueOnce(new Error("apply failed"));
    await store.setMaps(["satellite"]);

    expect(deregisterObject).toHaveBeenCalledWith("basemap-1");
    expect(deleteRequest).toHaveBeenCalledWith(
      expect.objectContaining({ params: { id: "basemap-1" } }),
    );
    expect(store.basemapId).toBeUndefined();
    expect(store.maps).toStrictEqual([]);
  });

  test("a failed build goes back to none and data changes no longer rebuild", async () => {
    const store = setupBasemapStore(mocks);
    backRequest.mockRejectedValueOnce(new Error("Basemap unavailable: no API key"));
    await store.setMaps(["satellite"]);

    expect(store.maps).toStrictEqual([]);

    setDataItems(georeferenced().slice(0, 1));
    await nextTick();
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);

    expect(backRequest).toHaveBeenCalledTimes(ONCE);
  });

  test("reset forgets the basemap without any request", async () => {
    const store = setupBasemapStore(mocks);
    await store.setMaps(["satellite"]);
    deregisterObject.mockClear();
    store.reset();

    expect(store.basemapId).toBeUndefined();
    expect(store.attribution).toBeUndefined();
    expect(deregisterObject).not.toHaveBeenCalled();
    expect(deleteRequest).not.toHaveBeenCalled();
  });

  test("reset makes the builds in flight obsolete", async () => {
    const store = setupBasemapStore(mocks);
    const slow = Promise.withResolvers();
    backRequest.mockReturnValueOnce(slow.promise);
    const building = store.setMaps(["satellite"]);
    store.reset();
    slow.resolve(buildResponse("basemap-1"));
    await building;

    expect(registerObject).not.toHaveBeenCalled();
    // The previous project's back was already cleared
    expect(deleteRequest).not.toHaveBeenCalled();
    expect(store.basemapId).toBeUndefined();
  });

  test("exports and imports the maps, opacities and crop", async () => {
    const store = setupBasemapStore(mocks);
    await store.setCrop(true, ["routes"]);

    expect(store.exportStores()).toStrictEqual({
      maps: ["satellite"],
      opacities: OPAQUE,
      crop: { ...UNCROPPED, routes: true },
    });

    await store.importStores({ maps: ["plan", "routes"], crop: { plan: true } });

    expect(store.maps).toStrictEqual(["plan", "routes"]);
    expect(store.crop).toStrictEqual({ ...UNCROPPED, plan: true });
  });

  test("shows satellite on its own once georeferenced data arrives", async () => {
    const store = setupBasemapStore(mocks);

    expect(store.maps).toStrictEqual(["satellite"]);

    // No setStyle call: a data change is enough to build the default map
    setDataItems(georeferenced().slice(0, 1));
    await nextTick();
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);
    const satelliteParams: unknown = expect.objectContaining({ maps: ["satellite"] });

    expect(backRequest).toHaveBeenCalledWith(expect.objectContaining({ params: satelliteParams }));
  });

  test("an app without the basemap option builds none and shows no basemap category", async () => {
    const store = setupBasemapStore(mocks, false);
    setDataItems(georeferenced().slice(0, 1));
    await nextTick();
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);
    await store.importStores({ maps: ["satellite"] });

    expect(backRequest).not.toHaveBeenCalled();
    expect(store.available).toBe(false);
  });

  test("data in another crs than the project stays out of the basemap", async () => {
    const store = setupBasemapStore(mocks);
    setDataItems([
      { data_id: "a", created_at: "1", crs: LAMBERT },
      { data_id: "c", created_at: "3", crs: { authority: "EPSG", code: "32631", name: "UTM" } },
    ]);
    await nextTick();
    await store.setMaps(["satellite"]);
    // BOX_A only: c is in UTM
    const boxAParams: unknown = expect.objectContaining({
      bounds: { x_min: 0, x_max: 10, y_min: 0, y_max: 20 },
      z: 5,
    });

    expect(backRequest).toHaveBeenLastCalledWith(expect.objectContaining({ params: boxAParams }));
  });
});
