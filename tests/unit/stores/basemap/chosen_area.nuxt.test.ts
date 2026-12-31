// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { BasemapBuildResponse } from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { BOUNDS, LAMBERT_BOUNDS, chosenArea } from "@ogw_tests/unit/helpers/chosen_area";
import { LAMBERT, UTM } from "@ogw_tests/unit/helpers/crs";
import {
  buildResponse,
  createBasemapMocks,
  georeferenced,
  setupBasemapStore,
} from "@ogw_tests/unit/helpers/basemap_store";
import type { MapStyle } from "@ogw_front/stores/basemap";
import { mockAs } from "@ogw_tests/utils";
import { mountCamera } from "@ogw_tests/unit/helpers/camera_viewer";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

vi.setConfig({ testTimeout: 10_000 });

const REBUILD_DELAY = 500;
const ONCE = 1;
const NO_GEOLOGY = "No geological map here";
const GEOLOGY_FAILED = "The geological map could not be downloaded";

function builtMaps(...maps: MapStyle[]): Record<string, unknown> {
  return { ...buildResponse("basemap-1"), maps: maps.map((map) => ({ map, sources: [map] })) };
}

function warnings(): (string | undefined)[] {
  return useFeedbackStore()
    .feedbacks.filter(({ type }) => type === "warning")
    .map(({ description }) => description);
}

describe("basemap store chosen area", () => {
  let mocks = createBasemapMocks();

  async function setupChosenArea(
    basemapOption = true,
  ): Promise<ReturnType<typeof setupBasemapStore>> {
    const store = setupBasemapStore(mocks, basemapOption);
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

  test("builds the map of the area without any data", async () => {
    const store = await setupChosenArea();

    expect(store.available).toBe(true);

    await store.rebuild();

    expect(mocks.backRequest).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        params: { maps: ["satellite"], crs: UTM, bounds: BOUNDS, z: 0, margin: false },
      }),
    );
    expect(store.basemapId).toBe("basemap-1");
  });

  test("builds on its own once an area is chosen, then again once it moves to another crs", async () => {
    await setupChosenArea();
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);

    expect(mocks.backRequest).toHaveBeenCalledTimes(ONCE);

    useCrsStore().setChosenArea({
      ...chosenArea(false),
      crs: LAMBERT,
      bounds: LAMBERT_BOUNDS,
    });
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);
    const params: unknown = expect.objectContaining({ crs: LAMBERT, bounds: LAMBERT_BOUNDS });

    expect(mocks.backRequest).toHaveBeenLastCalledWith(expect.objectContaining({ params }));
  });

  test("the area out of the project crs has no map", async () => {
    const store = await setupChosenArea();
    useCrsStore().setProjectCrs(LAMBERT);
    await store.rebuild();

    expect(store.available).toBe(false);
    expect(mocks.backRequest).not.toHaveBeenCalled();
  });

  test("the map goes away with the area", async () => {
    const store = await setupChosenArea();
    await store.rebuild();
    useCrsStore().chosenArea = undefined;
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);

    expect(store.available).toBe(false);
    expect(store.basemapId).toBeUndefined();
    expect(mocks.deregisterObject).toHaveBeenCalledWith("basemap-1");
  });

  test("the georeferenced data replace the area", async () => {
    const store = await setupChosenArea();
    setDataItems(georeferenced());
    // The project follows its data
    await nextTick();
    await store.rebuild();

    // The request of the data, without a margin parameter
    expect(mocks.backRequest).toHaveBeenLastCalledWith(
      expect.objectContaining({
        params: {
          maps: ["satellite"],
          crs: LAMBERT,
          bounds: { x_min: 0, y_min: -10, x_max: 30, y_max: 20 },
          z: 5,
        },
      }),
    );
  });

  test("an app without the basemap option builds nothing", async () => {
    const store = await setupChosenArea(false);
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);
    await store.rebuild();

    expect(store.available).toBe(false);
    expect(mocks.backRequest).not.toHaveBeenCalled();
  });

  // The viewer moves its camera to the first thing it shows: it must look where the app does
  test("the viewer takes the camera of the app back once the map is added", async () => {
    const store = await setupChosenArea();
    mountCamera();
    await store.rebuild();
    const { mesh, viewer } = viewer_schemas.opengeodeweb_viewer;
    const sent = mocks.viewerRequest.mock.calls.map(
      ([request]) => mockAs<{ schema: unknown }>(request).schema,
    );

    expect(sent).toStrictEqual([
      mesh.apply_basemap,
      mesh.basemap_drape,
      viewer.update_camera,
      viewer.render,
    ]);
  });

  test("the map stays when a viewer refuses its camera", async () => {
    const store = await setupChosenArea();
    mountCamera();
    const { update_camera } = viewer_schemas.opengeodeweb_viewer.viewer;
    // The map and its drape are accepted, then the camera is refused
    mocks.viewerRequest
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(new Error("viewer closed"));
    await store.rebuild();

    expect(mocks.viewerRequest).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({ schema: update_camera }),
    );
    expect(store.basemapId).toBe("basemap-1");
    expect(store.maps).toStrictEqual(["satellite"]);
    expect(mocks.deregisterObject).not.toHaveBeenCalled();
  });

  test("the camera is left alone when the map lies under data", async () => {
    const store = setupBasemapStore(mocks);
    mountCamera();
    await store.rebuild();
    const { update_camera } = viewer_schemas.opengeodeweb_viewer.viewer;

    expect(mocks.viewerRequest).not.toHaveBeenCalledWith(
      expect.objectContaining({ schema: update_camera }),
    );
  });

  test("a geology that could not be downloaded is not called missing", async () => {
    const store = await setupChosenArea();
    mocks.backRequest.mockResolvedValue({ ...builtMaps("satellite"), failed_maps: ["geology"] });
    await store.setMaps(["satellite", "geology"]);

    expect(warnings()).toStrictEqual([GEOLOGY_FAILED]);
    expect(store.maps).toStrictEqual(["satellite", "geology"]);
  });

  test("warns once per build when no source has the geology of the area", async () => {
    const store = await setupChosenArea();
    mocks.backRequest.mockResolvedValue(builtMaps("satellite"));
    // The build of the area itself, without geology
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);
    await store.setMaps(["satellite", "geology"]);

    expect(warnings()).toStrictEqual([NO_GEOLOGY]);

    // Temporary
    await vi.advanceTimersByTimeAsync(useFeedbackStore().feedbacks_timeout_miliseconds);

    expect(warnings()).toStrictEqual([]);
  });

  test("does not warn when the geology is built, nor when it was not asked for", async () => {
    const store = await setupChosenArea();
    await store.setMaps(["satellite"]);
    mocks.backRequest.mockResolvedValue(builtMaps("satellite", "geology"));
    await store.setMaps(["satellite", "geology"]);

    expect(warnings()).toStrictEqual([]);
  });

  test("does not warn for the detail of a camera", async () => {
    const store = await setupChosenArea();
    mocks.backRequest.mockResolvedValue(builtMaps("satellite", "geology"));
    await store.setMaps(["satellite", "geology"]);
    const detail = mockAs<BasemapBuildResponse>(builtMaps("satellite"));
    await store.applyBasemap(detail, "basemap detail", {
      basemapId: "basemap-1",
      viewerId: "viewer_1",
    });

    expect(warnings()).toStrictEqual([]);
  });
});
