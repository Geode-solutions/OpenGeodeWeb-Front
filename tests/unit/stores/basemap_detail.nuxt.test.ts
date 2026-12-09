// oxlint-disable vitest/require-mock-type-parameters, no-magic-numbers
import {
  type BasemapDetailMocks,
  resolveDetail,
  setupWithBase,
} from "@ogw_tests/unit/helpers/basemap_detail_setup";
import {
  DETAIL_ZOOM,
  REST_DELAY,
  type ViewerRequest,
  flush,
  holdDetail,
  layersOf,
  moveCamera,
  panCameraSlightly,
  refuseDetail,
  zoomCamera,
} from "@ogw_tests/unit/helpers/basemap_detail";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

vi.setConfig({ testTimeout: 10_000 });

describe("basemap detail store", () => {
  const mocks: BasemapDetailMocks = {
    backRequest: vi.fn(),
    deleteRequest: vi.fn(),
    viewerRequest: vi.fn<(request: ViewerRequest) => Promise<unknown>>(),
    deregisterObject: vi.fn(),
    slowDetail: undefined,
  };

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("builds a detail once the camera rests", async () => {
    const { basemap, detail } = await setupWithBase(mocks);
    await vi.advanceTimersByTimeAsync(REST_DELAY);
    const params: unknown = expect.objectContaining({ margin: false, max_pixels: 1000 });

    expect(mocks.backRequest).toHaveBeenLastCalledWith(expect.objectContaining({ params }));

    const apply: unknown = expect.objectContaining({ detail_of: basemap.basemapId });

    expect(mocks.viewerRequest).toHaveBeenCalledWith(expect.objectContaining({ params: apply }));
    expect(detail.detailId).toBe("detail-1");
  });

  test("a small move within the sharp area rebuilds nothing", async () => {
    await setupWithBase(mocks);
    await vi.advanceTimersByTimeAsync(REST_DELAY);
    mocks.backRequest.mockClear();
    panCameraSlightly();
    await vi.advanceTimersByTimeAsync(REST_DELAY);

    expect(mocks.backRequest).not.toHaveBeenCalled();
  });

  // A sharp patch left in a wider view would show as a rectangle until the next detail
  test("zooming out of the detail removes it at once, before the rest delay", async () => {
    const { detail } = await setupWithBase(mocks);
    await vi.advanceTimersByTimeAsync(REST_DELAY);
    zoomCamera(4);
    await flush();

    expect(detail.detailId).toBeUndefined();
    expect(mocks.deregisterObject).toHaveBeenCalledWith("detail-1");
  });

  test("zooming in one step further replaces the detail", async () => {
    const { detail } = await setupWithBase(mocks);
    await vi.advanceTimersByTimeAsync(REST_DELAY);
    zoomCamera(0.4);
    await vi.advanceTimersByTimeAsync(REST_DELAY);

    expect(detail.detailId).toBe("detail-2");
    expect(mocks.deregisterObject).toHaveBeenCalledWith("detail-1");
  });

  test("no detail when the base is already fine enough", async () => {
    const { detail } = await setupWithBase(mocks, { baseColumns: 64 });
    await vi.advanceTimersByTimeAsync(REST_DELAY);

    expect(detail.detailId).toBeUndefined();
  });

  test("a camera moving during the build makes the detail obsolete", async () => {
    const { detail } = await setupWithBase(mocks, { slowDetail: true });
    await vi.advanceTimersByTimeAsync(REST_DELAY);
    moveCamera();
    resolveDetail(mocks);
    await flush();

    expect(detail.detailId).toBeUndefined();
    expect(mocks.deleteRequest).toHaveBeenCalledWith(
      expect.objectContaining({ params: { id: "detail-1" } }),
    );
  });

  test("a new base removes the detail", async () => {
    const { basemap, detail } = await setupWithBase(mocks);
    await vi.advanceTimersByTimeAsync(REST_DELAY);
    await basemap.rebuild();
    await flush();

    expect(detail.detailId).toBeUndefined();
    expect(mocks.deregisterObject).toHaveBeenCalledWith("detail-1");
  });

  test("map states reach the detail too", async () => {
    const { basemap } = await setupWithBase(mocks);
    await vi.advanceTimersByTimeAsync(REST_DELAY);
    mocks.viewerRequest.mockClear();
    await basemap.setOpacity("satellite", 0.5);
    await flush();
    const ids = mocks.viewerRequest.mock.calls.map(([request]) => request.params.id);

    expect(ids).toContain("detail-1");
  });

  test("a detail the viewer refuses is removed", async () => {
    const { detail } = await setupWithBase(mocks);
    mocks.viewerRequest.mockImplementation(refuseDetail);
    await vi.advanceTimersByTimeAsync(REST_DELAY);

    expect(mocks.deregisterObject).toHaveBeenCalledWith("detail-1");
    expect(mocks.deleteRequest).toHaveBeenCalledWith(
      expect.objectContaining({ params: { id: "detail-1" } }),
    );
    expect(detail.detailId).toBeUndefined();
  });

  test("map states changed while the detail is applied reach it", async () => {
    const { basemap } = await setupWithBase(mocks);
    const pending = Promise.withResolvers<unknown>();
    mocks.viewerRequest.mockImplementation(holdDetail(pending.promise));
    await vi.advanceTimersByTimeAsync(REST_DELAY);
    await basemap.setOpacity("satellite", 0.5);
    pending.resolve({});
    await flush();
    const sent = layersOf(
      mocks.viewerRequest.mock.calls.map(([request]) => request),
      "detail-1",
    );

    expect(sent.at(-1)?.params.layers?.[0]?.opacity).toBe(0.5);
  });

  test("a project reset forgets the detail without any request", async () => {
    const { basemap, detail } = await setupWithBase(mocks);
    await vi.advanceTimersByTimeAsync(REST_DELAY);
    mocks.deregisterObject.mockClear();
    mocks.deleteRequest.mockClear();
    basemap.reset();
    await flush();

    expect(detail.detailId).toBeUndefined();
    expect(mocks.deregisterObject).not.toHaveBeenCalled();
    expect(mocks.deleteRequest).not.toHaveBeenCalled();
  });

  test("no finer zoom: the same view builds nothing, a closer view asks again", async () => {
    const { detail } = await setupWithBase(mocks, { detailZooms: [14] });
    await vi.advanceTimersByTimeAsync(REST_DELAY);

    expect(detail.detailId).toBeUndefined();

    mocks.backRequest.mockClear();
    panCameraSlightly();
    await vi.advanceTimersByTimeAsync(REST_DELAY);

    expect(mocks.backRequest).not.toHaveBeenCalled();

    zoomCamera(0.4);
    await vi.advanceTimersByTimeAsync(REST_DELAY);
    const params: unknown = expect.objectContaining({ margin: false });

    expect(mocks.backRequest).toHaveBeenCalledWith(expect.objectContaining({ params }));
  });

  test("a remembered step removes the detail still shown", async () => {
    const { detail } = await setupWithBase(mocks, { detailZooms: [DETAIL_ZOOM, 14] });
    await vi.advanceTimersByTimeAsync(REST_DELAY);

    expect(detail.detailId).toBe("detail-1");

    zoomCamera(0.4);
    await vi.advanceTimersByTimeAsync(REST_DELAY);

    expect(detail.detailId).toBeUndefined();
    expect(mocks.deregisterObject).toHaveBeenCalledWith("detail-1");
    expect(mocks.deleteRequest).toHaveBeenCalledWith(
      expect.objectContaining({ params: { id: "detail-1" } }),
    );
  });

  test("a map shown again but missing from the detail drops it", async () => {
    const { basemap, detail } = await setupWithBase(mocks);
    await basemap.setMaps(["satellite", "plan"]);
    // Plan stays in the base: hiding it only recomposes, and the next detail is built without it
    await basemap.setMaps(["satellite"]);
    await vi.advanceTimersByTimeAsync(REST_DELAY);

    expect(detail.detailId).toBe("detail-1");

    mocks.backRequest.mockClear();
    await basemap.setMaps(["satellite", "plan"]);
    await flush();

    expect(detail.detailId).toBeUndefined();

    await vi.advanceTimersByTimeAsync(REST_DELAY);
    const params: unknown = expect.objectContaining({ maps: ["satellite", "plan"], margin: false });

    expect(mocks.backRequest).toHaveBeenCalledWith(expect.objectContaining({ params }));
  });

  test("hiding the basemap drops the detail", async () => {
    const { basemap, detail } = await setupWithBase(mocks);
    await vi.advanceTimersByTimeAsync(REST_DELAY);
    await basemap.setMaps([]);
    await vi.advanceTimersByTimeAsync(REST_DELAY);

    expect(detail.detailId).toBeUndefined();
    expect(mocks.deregisterObject).toHaveBeenCalledWith("detail-1");
  });
});
