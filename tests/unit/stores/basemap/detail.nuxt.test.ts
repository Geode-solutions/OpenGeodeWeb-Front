// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  BASE_ZOOM,
  DETAIL_ZOOM,
  flush,
  holdDetail,
  layersOf,
  moveCamera,
  panCameraSlightly,
  refuseDetail,
  zoomCamera,
} from "@ogw_tests/unit/helpers/basemap_detail";
import {
  createBasemapDetailMocks,
  resolveDetail,
  setupBasemapDetail,
} from "@ogw_tests/unit/helpers/basemap_detail_setup";
import { disposeViewerStoresOf } from "@ogw_internal/stores/viewers/viewer_scope";

vi.setConfig({ testTimeout: 10_000 });

const REST_DELAY = 250;
const ZOOM_IN = 0.4;
const HALF_OPACITY = 0.5;

describe("basemap detail store", () => {
  let mocks = createBasemapDetailMocks();
  let { backRequest, deleteRequest, viewerRequest, deregisterObject } = mocks;

  beforeEach(() => {
    vi.useFakeTimers();
    mocks = createBasemapDetailMocks();
    ({ backRequest, deleteRequest, viewerRequest, deregisterObject } = mocks);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("builds a detail once the camera rests", async () => {
    const { basemap, detail } = await setupBasemapDetail(mocks);
    await vi.advanceTimersByTimeAsync(REST_DELAY);
    const params: unknown = expect.objectContaining({ margin: false, max_pixels: 1000 });

    expect(backRequest).toHaveBeenLastCalledWith(expect.objectContaining({ params }));

    // The detail has its own sources: its credit is not the one of the base
    const apply: unknown = expect.objectContaining({
      detail_of: basemap.basemapId,
      attribution: "© Detail tiles 1",
    });

    expect(viewerRequest).toHaveBeenCalledWith(expect.objectContaining({ params: apply }));
    expect(detail.detailId).toBe("detail-1");
    expect(detail.attribution).toBe("© Detail tiles 1");
    // The detail follows the camera of this viewer: it is shown there only
    expect(viewerRequest).toHaveBeenCalledWith(
      expect.objectContaining({ params: { viewer_id: "viewer_1", id: "detail-1" } }),
    );
  });

  test("a small move within the sharp area rebuilds nothing", async () => {
    await setupBasemapDetail(mocks);
    await vi.advanceTimersByTimeAsync(REST_DELAY);
    backRequest.mockClear();
    panCameraSlightly();
    await vi.advanceTimersByTimeAsync(REST_DELAY);

    expect(backRequest).not.toHaveBeenCalled();
  });

  // A sharp patch left in a wider view would show as a rectangle until the next detail
  test("zooming out of the detail removes it at once, before the rest delay", async () => {
    const { detail } = await setupBasemapDetail(mocks);
    await vi.advanceTimersByTimeAsync(REST_DELAY);
    zoomCamera(4);
    await flush();

    expect(detail.detailId).toBeUndefined();
    expect(detail.attribution).toBeUndefined();
    expect(deregisterObject).toHaveBeenCalledWith("detail-1");
  });

  test("zooming in one step further replaces the detail", async () => {
    const { detail } = await setupBasemapDetail(mocks);
    await vi.advanceTimersByTimeAsync(REST_DELAY);
    zoomCamera(ZOOM_IN);
    await vi.advanceTimersByTimeAsync(REST_DELAY);

    expect(detail).toMatchObject({ detailId: "detail-2", attribution: "© Detail tiles 2" });
    expect(deregisterObject).toHaveBeenCalledWith("detail-1");
  });

  test("no detail when the base is already fine enough", async () => {
    const { detail } = await setupBasemapDetail(mocks, { baseColumns: 64 });
    await vi.advanceTimersByTimeAsync(REST_DELAY);

    expect(detail.detailId).toBeUndefined();
  });

  test("a camera moving during the build makes the detail obsolete", async () => {
    const { detail } = await setupBasemapDetail(mocks, { slowDetail: true });
    await vi.advanceTimersByTimeAsync(REST_DELAY);
    moveCamera();
    resolveDetail(mocks);
    await flush();

    expect(detail.detailId).toBeUndefined();
    expect(deleteRequest).toHaveBeenCalledWith(
      expect.objectContaining({ params: { id: "detail-1" } }),
    );
  });

  test("a new base removes the detail", async () => {
    const { basemap, detail } = await setupBasemapDetail(mocks);
    await vi.advanceTimersByTimeAsync(REST_DELAY);
    await basemap.rebuild();
    await flush();

    expect(detail.detailId).toBeUndefined();
    expect(deregisterObject).toHaveBeenCalledWith("detail-1");
  });

  test("map states reach the detail too", async () => {
    const { basemap } = await setupBasemapDetail(mocks);
    await vi.advanceTimersByTimeAsync(REST_DELAY);
    viewerRequest.mockClear();
    await basemap.setOpacity("satellite", HALF_OPACITY);
    await flush();
    const ids = viewerRequest.mock.calls.map(([request]) => request.params.id);

    expect(ids).toContain("detail-1");
  });

  test("a detail the viewer refuses is removed", async () => {
    const { detail } = await setupBasemapDetail(mocks);
    viewerRequest.mockImplementation(refuseDetail);
    await vi.advanceTimersByTimeAsync(REST_DELAY);

    expect(deregisterObject).toHaveBeenCalledWith("detail-1");
    expect(deleteRequest).toHaveBeenCalledWith(
      expect.objectContaining({ params: { id: "detail-1" } }),
    );
    expect(detail.detailId).toBeUndefined();
  });

  test("map states changed while the detail is applied reach it", async () => {
    const { basemap } = await setupBasemapDetail(mocks);
    const pending = Promise.withResolvers<unknown>();
    viewerRequest.mockImplementation(holdDetail(pending.promise));
    await vi.advanceTimersByTimeAsync(REST_DELAY);
    await basemap.setOpacity("satellite", HALF_OPACITY);
    pending.resolve({});
    await flush();
    const sent = layersOf(
      viewerRequest.mock.calls.map(([request]) => request),
      "detail-1",
    );

    expect(sent.at(-1)?.params.layers?.[0]?.opacity).toBe(HALF_OPACITY);
  });

  test("a project reset forgets the detail without any request", async () => {
    const { basemap, detail } = await setupBasemapDetail(mocks);
    await vi.advanceTimersByTimeAsync(REST_DELAY);
    deregisterObject.mockClear();
    deleteRequest.mockClear();
    basemap.reset();
    await flush();

    expect(detail.detailId).toBeUndefined();
    expect(deregisterObject).not.toHaveBeenCalled();
    expect(deleteRequest).not.toHaveBeenCalled();
  });

  test("no finer zoom: the same view builds nothing, a closer view asks again", async () => {
    const { detail } = await setupBasemapDetail(mocks, { detailZooms: [BASE_ZOOM] });
    await vi.advanceTimersByTimeAsync(REST_DELAY);

    expect(detail.detailId).toBeUndefined();

    backRequest.mockClear();
    panCameraSlightly();
    await vi.advanceTimersByTimeAsync(REST_DELAY);

    expect(backRequest).not.toHaveBeenCalled();

    zoomCamera(ZOOM_IN);
    await vi.advanceTimersByTimeAsync(REST_DELAY);
    const params: unknown = expect.objectContaining({ margin: false });

    expect(backRequest).toHaveBeenCalledWith(expect.objectContaining({ params }));
  });

  test("a remembered step removes the detail still shown", async () => {
    const { detail } = await setupBasemapDetail(mocks, { detailZooms: [DETAIL_ZOOM, BASE_ZOOM] });
    await vi.advanceTimersByTimeAsync(REST_DELAY);

    expect(detail.detailId).toBe("detail-1");

    zoomCamera(ZOOM_IN);
    await vi.advanceTimersByTimeAsync(REST_DELAY);

    expect(detail.detailId).toBeUndefined();
    expect(deregisterObject).toHaveBeenCalledWith("detail-1");
    expect(deleteRequest).toHaveBeenCalledWith(
      expect.objectContaining({ params: { id: "detail-1" } }),
    );
  });

  test("a map shown again but missing from the detail drops it", async () => {
    const { basemap, detail } = await setupBasemapDetail(mocks);
    await basemap.setMaps(["satellite", "plan"]);
    // Plan stays in the base: hiding it only recomposes, and the next detail is built without it
    await basemap.setMaps(["satellite"]);
    await vi.advanceTimersByTimeAsync(REST_DELAY);

    expect(detail.detailId).toBe("detail-1");

    backRequest.mockClear();
    await basemap.setMaps(["satellite", "plan"]);
    await flush();

    expect(detail.detailId).toBeUndefined();

    await vi.advanceTimersByTimeAsync(REST_DELAY);
    const params: unknown = expect.objectContaining({ maps: ["satellite", "plan"], margin: false });

    expect(backRequest).toHaveBeenCalledWith(expect.objectContaining({ params }));
  });

  test("hiding the basemap drops the detail", async () => {
    const { basemap, detail } = await setupBasemapDetail(mocks);
    await vi.advanceTimersByTimeAsync(REST_DELAY);
    await basemap.setMaps([]);
    await vi.advanceTimersByTimeAsync(REST_DELAY);

    expect(detail.detailId).toBeUndefined();
    expect(deregisterObject).toHaveBeenCalledWith("detail-1");
  });

  test("closing the viewer deletes its detail", async () => {
    await setupBasemapDetail(mocks);
    await vi.advanceTimersByTimeAsync(REST_DELAY);

    disposeViewerStoresOf("viewer_1");
    await flush();

    expect(deregisterObject).toHaveBeenCalledWith("detail-1");
    expect(deleteRequest).toHaveBeenCalledWith(
      expect.objectContaining({ params: { id: "detail-1" } }),
    );
  });
});
