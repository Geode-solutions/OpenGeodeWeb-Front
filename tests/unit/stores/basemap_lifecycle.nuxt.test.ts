// oxlint-disable vitest/require-mock-type-parameters, no-magic-numbers
import {
  type BasemapMocks,
  LAMBERT,
  buildResponse,
  georeferenced,
  setupBasemap,
} from "@ogw_tests/unit/helpers/basemap";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { setDataItems } from "@ogw_tests/unit/stores/data_helpers";

vi.setConfig({ testTimeout: 10_000 });

const OPAQUE = { satellite: 1, plan: 1, geology: 1, routes: 1 };
const UNCROPPED = { satellite: false, plan: false, geology: false, routes: false };
const REBUILD_DELAY = 500;
const ONCE = 1;

describe("basemap store lifecycle", () => {
  const mocks: BasemapMocks = {
    backRequest: vi.fn(),
    deleteRequest: vi.fn(),
    remoteRender: vi.fn(),
    viewerRequest: vi.fn(),
    registerObject: vi.fn(),
    deregisterObject: vi.fn(),
  };

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("a failed apply removes the new basemap and goes back to none", async () => {
    const store = setupBasemap(mocks);
    mocks.viewerRequest.mockRejectedValueOnce(new Error("apply failed"));
    await store.setMaps(["satellite"]);

    expect(mocks.deregisterObject).toHaveBeenCalledWith("basemap-1");
    expect(mocks.deleteRequest).toHaveBeenCalledWith(
      expect.objectContaining({ params: { id: "basemap-1" } }),
    );
    expect(store.basemapId).toBeUndefined();
    expect(store.maps).toStrictEqual([]);
  });

  test("a failed build goes back to none and data changes no longer rebuild", async () => {
    const store = setupBasemap(mocks);
    mocks.backRequest.mockRejectedValueOnce(new Error("Basemap unavailable: no API key"));
    await store.setMaps(["satellite"]);

    expect(store.maps).toStrictEqual([]);

    setDataItems(georeferenced().slice(0, 1));
    await nextTick();
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);

    expect(mocks.backRequest).toHaveBeenCalledTimes(ONCE);
  });

  test("reset forgets the basemap without any request", async () => {
    const store = setupBasemap(mocks);
    await store.setMaps(["satellite"]);
    mocks.deregisterObject.mockClear();
    store.reset();

    expect(store.basemapId).toBeUndefined();
    expect(store.attribution).toBeUndefined();
    expect(mocks.deregisterObject).not.toHaveBeenCalled();
    expect(mocks.deleteRequest).not.toHaveBeenCalled();
  });

  test("reset makes the builds in flight obsolete", async () => {
    const store = setupBasemap(mocks);
    const slow = Promise.withResolvers();
    mocks.backRequest.mockReturnValueOnce(slow.promise);
    const building = store.setMaps(["satellite"]);
    store.reset();
    slow.resolve(buildResponse("basemap-1"));
    await building;

    expect(mocks.registerObject).not.toHaveBeenCalled();
    // The previous project's back was already cleared
    expect(mocks.deleteRequest).not.toHaveBeenCalled();
    expect(store.basemapId).toBeUndefined();
  });

  test("exports and imports the maps, opacities and crop", async () => {
    const store = setupBasemap(mocks);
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
    const store = setupBasemap(mocks);

    expect(store.maps).toStrictEqual(["satellite"]);

    // No setStyle call: a data change is enough to build the default map
    setDataItems(georeferenced().slice(0, 1));
    await nextTick();
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);
    const satelliteParams: unknown = expect.objectContaining({ maps: ["satellite"] });

    expect(mocks.backRequest).toHaveBeenCalledWith(
      expect.objectContaining({ params: satelliteParams }),
    );
  });

  test("an app without the basemap option builds none and shows no basemap category", async () => {
    const store = setupBasemap(mocks, false);
    setDataItems(georeferenced().slice(0, 1));
    await nextTick();
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);
    await store.importStores({ maps: ["satellite"] });

    expect(mocks.backRequest).not.toHaveBeenCalled();
    expect(store.available).toBe(false);
  });

  test("data in another crs than the project stays out of the basemap", async () => {
    const store = setupBasemap(mocks);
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

    expect(mocks.backRequest).toHaveBeenLastCalledWith(
      expect.objectContaining({ params: boxAParams }),
    );
  });
});
