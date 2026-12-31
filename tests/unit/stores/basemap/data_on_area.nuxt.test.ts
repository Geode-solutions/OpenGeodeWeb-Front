// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import {
  BOUNDS,
  INSIDE,
  OUTSIDE,
  POINT_ID,
  chosenArea,
  showPoint,
} from "@ogw_tests/unit/helpers/chosen_area";
import { createBasemapMocks, setupBasemapStore } from "@ogw_tests/unit/helpers/basemap_store";
import { UTM } from "@ogw_tests/unit/helpers/crs";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { useCrsStore } from "@ogw_front/stores/crs";

vi.setConfig({ testTimeout: 10_000 });

const REBUILD_DELAY = 500;
const ONCE = 1;

describe("basemap store data on a chosen area", () => {
  let mocks = createBasemapMocks();

  async function setupChosenArea(): Promise<ReturnType<typeof setupBasemapStore>> {
    const store = setupBasemapStore(mocks);
    setDataItems([]);
    // The project has no data left to follow
    await nextTick();
    useCrsStore().setChosenArea(chosenArea());
    return store;
  }

  beforeEach(() => {
    vi.useFakeTimers();
    mocks = createBasemapMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("a point created in the area keeps its map, draped on it", async () => {
    const store = await setupChosenArea();
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);
    // The end of the build
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);
    mocks.viewerRequest.mockClear();
    mocks.remoteRender.mockClear();
    showPoint(INSIDE);
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);

    expect(mocks.backRequest).toHaveBeenCalledTimes(ONCE);
    expect(mocks.deregisterObject).not.toHaveBeenCalled();
    expect(store.basemapId).toBe("basemap-1");
    // Without a camera request
    expect(mocks.viewerRequest).toHaveBeenCalledExactlyOnceWith({
      schema: viewer_schemas.opengeodeweb_viewer.mesh.basemap_drape,
      params: { id: "basemap-1", data_ids: [POINT_ID] },
    });
    expect(mocks.remoteRender).toHaveBeenCalledExactlyOnceWith();
  });

  test("a point created while the map is built is draped once the map is shown", async () => {
    await setupChosenArea();
    const slow = Promise.withResolvers<unknown>();
    mocks.registerObject.mockReturnValueOnce(slow.promise);
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);
    showPoint(INSIDE);
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);
    slow.resolve({});
    await vi.advanceTimersByTimeAsync(0);
    const { basemap_drape } = viewer_schemas.opengeodeweb_viewer.mesh;

    expect(mocks.backRequest).toHaveBeenCalledTimes(ONCE);
    expect(mocks.viewerRequest).toHaveBeenLastCalledWith({
      schema: basemap_drape,
      params: { id: "basemap-1", data_ids: [POINT_ID] },
    });
  });

  test("a point created out of the area takes the map, which comes back without it", async () => {
    await setupChosenArea();
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);
    showPoint(OUTSIDE);
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);
    const { x, y } = OUTSIDE;

    expect(mocks.backRequest).toHaveBeenLastCalledWith(
      expect.objectContaining({
        params: {
          maps: ["satellite"],
          crs: UTM,
          bounds: { x_min: x, y_min: y, x_max: x, y_max: y },
          z: 0,
        },
      }),
    );

    setDataItems([]);
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);
    const params: unknown = expect.objectContaining({ bounds: BOUNDS, margin: false });

    expect(mocks.backRequest).toHaveBeenLastCalledWith(expect.objectContaining({ params }));
  });
});
