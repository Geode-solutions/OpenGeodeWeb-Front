// oxlint-disable vitest/require-mock-type-parameters, no-magic-numbers
import {
  type BasemapMocks,
  FIRST_DATA,
  LAMBERT,
  buildResponse,
  fakeActor,
  georeferenced,
  setupBasemap,
} from "@ogw_tests/unit/helpers/basemap";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { setDataItems } from "@ogw_tests/unit/stores/data_helpers";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

vi.setConfig({ testTimeout: 10_000 });

const REBUILD_DELAY = 500;
const ONCE = 1;
const TWICE = 2;
// Data ids in hybridDb: a and c are georeferenced, b is still in local coordinates
const LOCAL_DATA = "b";

describe("basemap store", () => {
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

  test("setMaps builds the basemap from the data bounds and the project crs", async () => {
    const store = setupBasemap(mocks);
    await store.setMaps(["satellite"]);

    expect(mocks.backRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        params: {
          maps: ["satellite"],
          bounds: { x_min: 0, y_min: -10, x_max: 30, y_max: 20 },
          crs: LAMBERT,
          z: 5,
        },
      }),
    );
    expect(mocks.registerObject).toHaveBeenCalledWith("basemap-1", "basemap");
    expect(mocks.viewerRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        params: {
          id: "basemap-1",
          columns: 2,
          rows: 3,
          maps: buildResponse("basemap-1").maps,
          layers: [{ map: "satellite", visible: true, opacity: 1, crop: false }],
        },
      }),
    );
    expect(store.basemapId).toBe("basemap-1");
    expect(store.attribution).toBe("© Test tiles");
  });

  test("the first build drapes the georeferenced data and renders", async () => {
    const store = setupBasemap(mocks);
    await store.setMaps(["satellite"]);

    expect(mocks.viewerRequest).toHaveBeenCalledWith(
      expect.objectContaining({ params: { id: "basemap-1", data_ids: ["a", "c"] } }),
    );
    // No previous basemap to remove: the build itself must render
    expect(mocks.remoteRender).toHaveBeenCalledWith();
  });

  test("data without crs is left out of the bounds", async () => {
    const store = setupBasemap(mocks);
    // Data still in local coordinates would stretch the basemap far from the georeferenced data
    Object.assign(useHybridViewerStore().hybridDb, {
      [LOCAL_DATA]: fakeActor([0, 1e9, 0, 1e9, -1e9, 0]),
    });
    await store.setMaps(["satellite"]);
    const params: unknown = expect.objectContaining({
      bounds: { x_min: 0, y_min: -10, x_max: 30, y_max: 20 },
      z: 5,
    });

    expect(mocks.backRequest).toHaveBeenCalledWith(expect.objectContaining({ params }));
  });

  test("rebuilds when georeferenced data moves without a crs change", async () => {
    const store = setupBasemap(mocks);
    await store.setMaps(["satellite"]);

    expect(mocks.backRequest).toHaveBeenCalledTimes(ONCE);

    // A re-align keeps the CRS but rebuilds the local actor at the new place
    Object.assign(useHybridViewerStore().hybridDb, {
      [FIRST_DATA]: fakeActor([100, 110, 100, 120, -5, 5]),
    });
    await nextTick();
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);

    expect(mocks.backRequest).toHaveBeenCalledTimes(TWICE);

    const params: unknown = expect.objectContaining({
      bounds: { x_min: 5, y_min: -10, x_max: 110, y_max: 120 },
    });

    expect(mocks.backRequest).toHaveBeenLastCalledWith(expect.objectContaining({ params }));
  });

  test("hiding keeps the basemap, showing it again builds nothing", async () => {
    const store = setupBasemap(mocks);
    await store.setMaps(["satellite"]);
    await store.setMaps([]);
    const hiddenLayers: unknown = expect.objectContaining({
      layers: [{ map: "satellite", visible: false, opacity: 1, crop: false }],
    });

    expect(mocks.viewerRequest).toHaveBeenLastCalledWith(
      expect.objectContaining({ params: hiddenLayers }),
    );

    await store.setMaps(["satellite"]);

    expect(mocks.backRequest).toHaveBeenCalledTimes(ONCE);
    expect(mocks.deleteRequest).not.toHaveBeenCalled();
  });

  test("a hidden basemap goes once the data changes: it would be out of date", async () => {
    const store = setupBasemap(mocks);
    await store.setMaps(["satellite"]);
    await store.setMaps([]);
    setDataItems(georeferenced().slice(0, 1));
    await nextTick();
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);

    expect(mocks.deleteRequest).toHaveBeenCalledWith(
      expect.objectContaining({ params: { id: "basemap-1" } }),
    );
    expect(mocks.backRequest).toHaveBeenCalledTimes(ONCE);
  });
});
