// oxlint-disable vitest/require-mock-type-parameters, no-magic-numbers
import { type BasemapMocks, buildResponse, setupBasemap } from "@ogw_tests/unit/helpers/basemap";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { mockAs } from "@ogw_tests/utils";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

vi.setConfig({ testTimeout: 10_000 });

const ONCE = 1;
const TWICE = 2;

interface Request {
  schema: { $id: string };
}

describe("basemap store layers", () => {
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

  test("builds the visible maps in one basemap", async () => {
    const store = setupBasemap(mocks);
    await store.setMaps(["routes", "satellite"]);
    const params: unknown = expect.objectContaining({ maps: ["satellite", "routes"] });

    expect(mocks.backRequest).toHaveBeenLastCalledWith(expect.objectContaining({ params }));

    const apply: unknown = expect.objectContaining({
      id: "basemap-1",
      maps: buildResponse("basemap-1").maps,
      layers: [{ map: "satellite", visible: true, opacity: 1, crop: false }],
    });

    expect(mocks.viewerRequest).toHaveBeenCalledWith(expect.objectContaining({ params: apply }));

    // The states go with the basemap: no second composition
    const layersRoute = viewer_schemas.opengeodeweb_viewer.mesh.basemap_layers.$id;
    const calls = mocks.viewerRequest.mock.calls.map(
      ([request]) => mockAs<Request>(request).schema.$id,
    );

    expect(calls).not.toContain(layersRoute);
  });

  test("hiding a map built in the basemap only recomposes it", async () => {
    const store = setupBasemap(mocks);
    const both = [
      { map: "satellite", sources: ["ign_orthophotos"] },
      { map: "routes", sources: ["ign_roads"] },
    ];
    mocks.backRequest.mockResolvedValueOnce({ ...buildResponse("basemap-1"), maps: both });
    await store.setMaps(["satellite", "routes"]);
    mocks.backRequest.mockClear();
    mocks.viewerRequest.mockClear();
    await store.setMaps(["satellite"]);

    expect(mocks.backRequest).not.toHaveBeenCalled();

    const layers: unknown = expect.arrayContaining([
      { map: "routes", visible: false, opacity: 1, crop: false },
    ]);

    expect(mocks.viewerRequest).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ params: { id: "basemap-1", layers } }),
    );
  });

  test("showing a map never downloaded rebuilds the basemap", async () => {
    const store = setupBasemap(mocks);
    await store.setMaps(["satellite"]);
    await store.setMaps(["satellite", "plan"]);

    expect(mocks.backRequest).toHaveBeenCalledTimes(TWICE);
  });

  test("opacity and crop recompose without building again", async () => {
    const store = setupBasemap(mocks);
    await store.setMaps(["satellite"]);
    mocks.viewerRequest.mockClear();
    await store.setOpacity("satellite", 0.5);
    await store.setCrop(true, ["satellite"]);

    expect(mocks.backRequest).toHaveBeenCalledTimes(ONCE);
    expect(mocks.viewerRequest).toHaveBeenLastCalledWith(
      expect.objectContaining({
        params: {
          id: "basemap-1",
          layers: [{ map: "satellite", visible: true, opacity: 0.5, crop: true }],
        },
      }),
    );
  });

  test("a layer change while the basemap is applied reaches the new basemap", async () => {
    const store = setupBasemap(mocks);
    // The first viewer request is the apply of the new basemap
    const apply = Promise.withResolvers<object>();
    mocks.viewerRequest.mockReturnValueOnce(apply.promise);
    const building = store.setMaps(["satellite"]);
    await vi.waitFor(() => {
      expect(mocks.viewerRequest).toHaveBeenCalledTimes(ONCE);
    });
    // The new basemap is not the current one yet: this change has nobody to go to
    await store.setOpacity("satellite", 0.3);
    apply.resolve({});
    await building;

    expect(mocks.viewerRequest).toHaveBeenLastCalledWith(
      expect.objectContaining({
        schema: viewer_schemas.opengeodeweb_viewer.mesh.basemap_layers,
        params: {
          id: "basemap-1",
          layers: [{ map: "satellite", visible: true, opacity: 0.3, crop: false }],
        },
      }),
    );
  });

  test("quick opacity changes are sent as one request after the running one", async () => {
    const store = setupBasemap(mocks);
    await store.setMaps(["satellite"]);
    mocks.viewerRequest.mockClear();
    const running = Promise.withResolvers<object>();
    mocks.viewerRequest.mockReturnValueOnce(running.promise);
    const first = store.setOpacity("satellite", 0.2);
    const second = store.setOpacity("satellite", 0.4);
    const third = store.setOpacity("satellite", 0.6);
    running.resolve({});
    await Promise.all([first, second, third]);

    expect(mocks.viewerRequest).toHaveBeenCalledTimes(TWICE);
    expect(mocks.viewerRequest).toHaveBeenLastCalledWith(
      expect.objectContaining({
        params: {
          id: "basemap-1",
          layers: [{ map: "satellite", visible: true, opacity: 0.6, crop: false }],
        },
      }),
    );
  });
});
