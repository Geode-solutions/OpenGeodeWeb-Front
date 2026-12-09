// oxlint-disable vitest/require-mock-type-parameters, no-magic-numbers
import {
  BOX_A,
  type BasemapMocks,
  FIRST_DATA,
  LAMBERT,
  buildResponse,
  fakeActor,
  georeferenced,
  setupBasemap,
} from "@ogw_tests/unit/helpers/basemap";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { DataItem } from "@ogw_front/stores/data";
import { mockAs } from "@ogw_tests/utils";
import { setDataItems } from "@ogw_tests/unit/stores/data_helpers";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

vi.setConfig({ testTimeout: 10_000 });

const OPAQUE = { satellite: 1, plan: 1, geology: 1, routes: 1 };
const REBUILD_DELAY = 500;
const HALF_DELAY = 100;
const ONCE = 1;
const TWICE = 2;

describe("basemap store rebuilds", () => {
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

  test("a newer build makes the running one obsolete", async () => {
    const store = setupBasemap(mocks);
    const slow = Promise.withResolvers();
    mocks.backRequest
      .mockReturnValueOnce(slow.promise)
      .mockResolvedValueOnce(buildResponse("basemap-2"));
    const first = store.setMaps(["satellite"]);
    await store.setMaps(["plan"]);
    slow.resolve(buildResponse("basemap-1"));
    await first;

    expect(store.basemapId).toBe("basemap-2");
    expect(mocks.registerObject).not.toHaveBeenCalledWith("basemap-1", "basemap");
    // Never registered in the viewer: only its back data is deleted
    expect(mocks.deregisterObject).not.toHaveBeenCalledWith("basemap-1");
    expect(mocks.deleteRequest).toHaveBeenCalledWith(
      expect.objectContaining({ params: { id: "basemap-1" } }),
    );
  });

  // On a project import, two rebuilds overlap: the superseded one must not take the maps back
  test("a build superseded while applying keeps the maps of the newer one", async () => {
    const store = setupBasemap(mocks);
    const slowApply = Promise.withResolvers();
    mocks.backRequest
      .mockResolvedValueOnce(buildResponse("basemap-1"))
      .mockResolvedValueOnce(buildResponse("basemap-2"));
    // The first viewer request is the apply of basemap-1
    mocks.viewerRequest.mockImplementationOnce(async () => {
      await slowApply.promise;
      return {};
    });
    const first = store.setMaps(["satellite"]);
    await vi.advanceTimersByTimeAsync(0);
    const second = store.rebuild();
    await vi.advanceTimersByTimeAsync(0);
    slowApply.resolve({});
    await Promise.all([first, second]);

    expect(store.basemapId).toBe("basemap-2");
    expect(store.layersParams()).toStrictEqual([
      { map: "satellite", visible: true, opacity: 1, crop: false },
    ]);
  });

  test("rebuilds once, 500 ms after the data changed", async () => {
    const store = setupBasemap(mocks);
    await store.setMaps(["satellite"]);

    expect(mocks.backRequest).toHaveBeenCalledTimes(ONCE);

    setDataItems([
      ...georeferenced(),
      mockAs<DataItem>({ data_id: "d", created_at: "4", crs: LAMBERT }),
    ]);
    await nextTick();
    vi.advanceTimersByTime(HALF_DELAY);
    setDataItems([
      ...georeferenced(),
      mockAs<DataItem>({ data_id: "e", created_at: "5", crs: LAMBERT }),
    ]);
    await nextTick();
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);

    expect(mocks.backRequest).toHaveBeenCalledTimes(TWICE);

    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);

    expect(mocks.backRequest).toHaveBeenCalledTimes(TWICE);
  });

  test("removes the basemap when no data is georeferenced anymore", async () => {
    const store = setupBasemap(mocks);
    await store.setMaps(["satellite"]);

    expect(store.available).toBe(true);

    setDataItems([{ data_id: "a", created_at: "1" }]);
    await nextTick();
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);

    // The viewer lets the mesh go before the back deletes its files
    expect(mocks.deregisterObject).toHaveBeenCalledBefore(mocks.deleteRequest);
    expect(store.basemapId).toBeUndefined();
    // No data in the project CRS: no map, so no Basemap category either
    expect(store.available).toBe(false);
  });

  test("rebuilds on import", async () => {
    const store = setupBasemap(mocks);
    await store.setMaps(["satellite"]);
    await store.importStores({ maps: ["routes"], opacities: OPAQUE });
    const params: unknown = expect.objectContaining({ maps: ["routes"] });

    expect(mocks.backRequest).toHaveBeenLastCalledWith(expect.objectContaining({ params }));
  });

  test("a build finishing its apply after the basemap was hidden is discarded", async () => {
    const store = setupBasemap(mocks);
    const apply = Promise.withResolvers();
    mocks.viewerRequest.mockReturnValueOnce(apply.promise);
    const building = store.setMaps(["satellite"]);
    await vi.waitFor(() => {
      expect(mocks.viewerRequest).toHaveBeenCalledTimes(ONCE);
    });
    await store.setMaps([]);
    apply.resolve({});
    await building;

    expect(mocks.deregisterObject).toHaveBeenCalledWith("basemap-1");
    expect(mocks.deleteRequest).toHaveBeenCalledWith(
      expect.objectContaining({ params: { id: "basemap-1" } }),
    );
    expect(store.basemapId).toBeUndefined();
    expect(store.attribution).toBeUndefined();
  });

  test("builds once the data gets displayed after an import without data", async () => {
    const store = setupBasemap(mocks);
    const { hybridDb } = useHybridViewerStore();
    for (const key of Object.keys(hybridDb)) {
      Reflect.deleteProperty(hybridDb, key);
    }
    await store.importStores({ maps: ["satellite"] });

    expect(mocks.backRequest).not.toHaveBeenCalled();

    Object.assign(hybridDb, { [FIRST_DATA]: fakeActor(BOX_A) });
    await nextTick();
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);

    expect(mocks.backRequest).toHaveBeenCalledTimes(ONCE);
    expect(store.basemapId).toBe("basemap-1");
  });
});
