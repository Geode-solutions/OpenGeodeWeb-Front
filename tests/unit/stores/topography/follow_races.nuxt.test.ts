// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { DATA_ID, createTopographyMocks } from "@ogw_tests/unit/helpers/topography_mocks";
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
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useDataStore } from "@ogw_front/stores/data";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { useTopographyStore } from "@ogw_front/stores/topography";

vi.setConfig({ testTimeout: 10_000 });

const NEARER = 50;
const ELSEWHERE = { distance: NEAR, y: 1500 };
const ELSEWHERE_AREA = { ...NEAR_AREA, y_min: 1200, y_max: 1800 };
const PART = { bounds: NEAR_AREA, margin: false, max_side: 512 };

describe("topography following a view that changes meanwhile", () => {
  let mocks = createTopographyMocks();

  // The near view, whose download the test answers itself
  async function zoomIn(): Promise<PromiseWithResolvers<Record<string, unknown>>> {
    const download = Promise.withResolvers<Record<string, unknown>>();
    mocks.topographyRequest.mockReturnValueOnce(download.promise);
    await moveTo({ distance: NEAR });
    return download;
  }

  beforeEach(async () => {
    mocks = createTopographyMocks();
    await setupFollowedView(mocks);
  });

  afterEach(closeViewers);

  test("it loads, and the former surface stays until the new one is there", async () => {
    const topographyStore = useTopographyStore();
    const download = await zoomIn();

    expect(topographyStore).toMatchObject({ loading: true, layerId: "surface-1" });
    expect(topographyStore.shownSurface).toMatchObject({ id: "surface-1" });

    download.resolve(surfaceOver("surface-near", PART));
    await wait();

    expect(topographyStore).toMatchObject({ loading: false, layerId: "surface-near" });
  });

  test("the last view waits, and a surface out of it is dropped", async () => {
    const download = await zoomIn();
    await moveTo({ distance: NEAR, y: 400 });
    await moveTo(ELSEWHERE);

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA]);

    download.resolve(surfaceOver("surface-near", PART));
    await wait();

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA, ELSEWHERE_AREA]);
    expect(mocks.deleteRequest).toHaveBeenCalledWith({ id: "surface-near" });
    expect(mocks.viewerRequest).not.toHaveBeenCalledWith(
      "add_to_viewer",
      expect.objectContaining({ id: "surface-near" }),
    );
  });

  test("a surface that still covers the view is shown, then the view is asked", async () => {
    const download = await zoomIn();
    await moveTo({ distance: NEARER });
    download.resolve(surfaceOver("surface-near", PART));
    await wait();

    expect(mocks.viewerRequest).toHaveBeenCalledWith(
      "add_to_viewer",
      expect.objectContaining({ id: "surface-near" }),
    );
    expect(askedAreas(mocks)).toHaveLength(2);
  });

  test("a failure out of the surface keeps it and the eye, and nothing follows until the eye is turned on", async () => {
    const topographyStore = useTopographyStore();
    const warn = vi.spyOn(useFeedbackStore(), "add_warning");
    await moveTo({ distance: NEAR });
    mocks.topographyRequest.mockRejectedValueOnce(new Error("502"));
    await moveTo(ELSEWHERE);
    await moveTo({ distance: NEAR, y: 400 });
    await moveTo(ELSEWHERE);

    expect(topographyStore).toMatchObject({ shown: true, loading: false, layerId: "surface-2" });
    expect(topographyStore.shownSurface).toMatchObject({ id: "surface-2" });
    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA, ELSEWHERE_AREA]);
    expect(warn).not.toHaveBeenCalled();

    await topographyStore.setShown(false);
    await topographyStore.setShown(true);
    await wait();

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA, ELSEWHERE_AREA, ELSEWHERE_AREA]);
  });

  test("without any provider for the view, the surface stays and nothing is said", async () => {
    const warn = vi.spyOn(useFeedbackStore(), "add_warning");
    mocks.providersRequest.mockResolvedValue({ providers: [] });
    await moveTo({ distance: NEAR });

    expect(useTopographyStore()).toMatchObject({ shown: true, layerId: "surface-1" });
    expect(warn).not.toHaveBeenCalled();
  });

  test("+ adds the surface shown, and the one that comes after is dropped", async () => {
    const topographyStore = useTopographyStore();
    const added = Promise.withResolvers<unknown>();
    mocks.addRequest.mockReturnValueOnce(added.promise);
    const download = await zoomIn();
    const adding = topographyStore.addToProject();
    await wait();
    download.resolve(surfaceOver("surface-near", PART));
    await wait();
    added.resolve({});
    vi.useRealTimers();
    await adding;
    await vi.waitFor(() => {
      expect(useDataStore().items.map((item) => item.data_id)).toContain("surface-1");
    });

    expect(mocks.addRequest).toHaveBeenCalledExactlyOnceWith({ id: "surface-1" });
    expect(mocks.deleteRequest).toHaveBeenCalledExactlyOnceWith({ id: "surface-near" });
    expect(topographyStore).toMatchObject({ shown: false, layerId: undefined });
  });

  test("a new project drops the surface that comes after", async () => {
    const topographyStore = useTopographyStore();
    const download = await zoomIn();
    topographyStore.reset();
    download.resolve(surfaceOver("surface-near", PART));
    await wait();

    expect(topographyStore).toMatchObject({ shown: false, loading: false, layerId: undefined });
    expect(mocks.deleteRequest).toHaveBeenCalledExactlyOnceWith({ id: "surface-near" });
  });
});

describe("maps over a topography following the view", () => {
  afterEach(closeViewers);

  test("the maps and their detail are draped on the new surface, and not built again", async () => {
    const mocks = createTopographyMocks();
    const maps = [{ map: "satellite" }];
    const grid = { columns: 1, rows: 1, maps, failed_maps: [] };
    const around = { x_min: -5000, y_min: -5000, x_max: 5000, y_max: 5000 };
    mocks.buildRequest
      .mockResolvedValueOnce({ ...grid, id: "basemap-1", zoom: 10, bounds: around })
      .mockResolvedValue({ ...grid, id: "detail-1", zoom: 18, columns: 4, bounds: NEAR_AREA });
    await setupFollowedView(mocks);
    await useBasemapStore().rebuild();
    // The detail comes first, then the surface it is draped on, then the camera rests long enough for another detail
    await moveTo({ distance: NEAR });
    await wait();
    await wait();

    expect(useTopographyStore().layerId).toBe("surface-2");
    expect(mocks.viewerRequest).toHaveBeenCalledWith("basemap_drape", {
      id: "basemap-1",
      data_ids: [DATA_ID, "surface-2"],
    });
    expect(mocks.buildRequest.mock.calls.map(([{ margin }]) => margin)).toStrictEqual([
      undefined,
      false,
    ]);
  });
});
