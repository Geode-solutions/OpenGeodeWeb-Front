// Local imports
import { DATA_ID, mockViewer, sentTo } from "@ogw_tests/unit/helpers/viewers";
// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { assertDefined, mockAs, setupActivePinia } from "@ogw_tests/utils";
import { disposeViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
import { useDataStore } from "@ogw_front/stores/data";
import { useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { useHybridViewerCore } from "@ogw_internal/stores/hybrid_viewer/core";
import { useHybridViewerFilters } from "@ogw_internal/stores/hybrid_viewer/filters";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";
import { newInstance as vtkCamera } from "@kitware/vtk.js/Rendering/Core/Camera";

const VIEWERS = ["viewer_1", "viewer_2", "viewer_3"];
const SHRINK_FACTOR = 0.5;

// A project import creates empty viewers: their data are added afterwards.
// Viewer 1 and viewer 2 show the data, viewer 3 does not
async function showViewers(): Promise<ReturnType<typeof mockViewer>> {
  const request = mockViewer();
  const viewersStore = useViewersStore();
  await viewersStore.importStores({
    viewers: VIEWERS.map((id) => ({ id, name: id, view_id: `view_${id.replace("viewer_", "")}` })),
    links: [],
    counter: VIEWERS.length,
  });
  viewersStore.contents = { viewer_1: [DATA_ID], viewer_2: [DATA_ID], viewer_3: [] };
  return request;
}

describe("hybrid viewer filters", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  afterEach(() => {
    for (const viewerId of VIEWERS) {
      disposeViewerScope(viewerId);
    }
  });

  test("renders its own viewer only when it filters a data", async () => {
    const request = await showViewers();
    await useHybridViewerFilters("viewer_1").setShrink([DATA_ID], SHRINK_FACTOR);

    const { viewer } = viewer_schemas.opengeodeweb_viewer;

    expect(sentTo(request, viewer.shrink)).toStrictEqual(["viewer_1"]);
    expect(sentTo(request, viewer.render)).toStrictEqual(["viewer_1"]);
  });

  test("explodes the light viewables of its own viewer only", async () => {
    const request = await showViewers();
    const camera = vtkCamera();
    const bounds = [0, 1, 0, 1, 0, 1];
    const renderer = {
      getActiveCamera: (): typeof camera => camera,
      computeVisiblePropBounds: (): number[] => bounds,
      resetCameraClippingRange: vi.fn<() => void>(),
    };
    const holder = useHybridViewerCore("viewer_1").genericRenderWindow;
    const otherHolder = useHybridViewerCore("viewer_2").genericRenderWindow;
    const otherRenderer = { ...renderer, resetCameraClippingRange: vi.fn<() => void>() };
    otherHolder.value = mockAs<typeof otherHolder.value>({
      getRenderer: (): typeof otherRenderer => otherRenderer,
      getRenderWindow: (): { render: () => void } => ({ render: vi.fn<() => void>() }),
      getInteractor: (): { disable: () => void; delete: () => void } => ({
        disable: vi.fn<() => void>(),
        delete: vi.fn<() => void>(),
      }),
      delete: vi.fn<() => void>(),
    });
    holder.value = mockAs<typeof holder.value>({
      getRenderer: (): typeof renderer => renderer,
      getRenderWindow: (): { render: () => void } => ({ render: vi.fn<() => void>() }),
      getInteractor: (): { disable: () => void; delete: () => void } => ({
        disable: vi.fn<() => void>(),
        delete: vi.fn<() => void>(),
      }),
      delete: vi.fn<() => void>(),
    });
    request.mockImplementation(async (sent) => {
      await Promise.resolve();
      return { view_id: "view", exploded_bounds: [], viewer_id: sent.params.viewer_id };
    });

    await useHybridViewerFilters("viewer_1").setExplode([DATA_ID], 1);

    const { viewer } = viewer_schemas.opengeodeweb_viewer;

    expect(sentTo(request, viewer.explode)).toStrictEqual(["viewer_1"]);
    expect(renderer.resetCameraClippingRange).toHaveBeenCalledWith();
    expect(otherRenderer.resetCameraClippingRange).not.toHaveBeenCalled();
    expect(sentTo(request, viewer.render)).not.toContain("viewer_2");
  });

  test("the tools of a viewer are saved with it and loaded by another one", async () => {
    const store = useHybridViewerStore("viewer_1");
    store.clippingFilter.applied = true;
    assertDefined(store.clippingFilter.planes[0]).origin = [1, 2, 3];
    store.clippingFilter.sliceEnabled = true;
    store.addSlice();
    store.shrinkFilter.factor = SHRINK_FACTOR;
    store.shrinkFilter.appliedFactor = SHRINK_FACTOR;
    store.explodeFilter.targetAllVisible = false;
    store.explodeFilter.selectedDatasetIds = [DATA_ID];
    store.thresholdFilter.selectedDatasetId = DATA_ID;
    store.addThreshold(DATA_ID);
    store.gridScale = true;
    const { filters } = store.exportStores();

    await useHybridViewerStore("viewer_2").importStores({ filters: structuredClone(filters) });

    expect(useHybridViewerStore("viewer_2").exportStores().filters).toStrictEqual(filters);
    expect(filters.clipping.slices).toHaveLength(2);
    expect(useHybridViewerStore("viewer_2").getThresholds(DATA_ID)).toHaveLength(1);
  });

  test("restoring an explosion leaves the cameras of the linked viewers", async () => {
    const request = mockViewer();
    const viewersStore = useViewersStore();
    await viewersStore.importStores({
      viewers: VIEWERS.map((id) => ({ id, name: id, view_id: id })),
      links: [{ id: "link_2", viewerIds: ["viewer_1", "viewer_2"] }],
      counter: VIEWERS.length,
    });
    viewersStore.contents = { viewer_1: [DATA_ID], viewer_2: [DATA_ID], viewer_3: [] };
    const dataStore: { registeredItems: unknown } = useDataStore();
    dataStore.registeredItems = [{ data_id: DATA_ID, geode_object_type: "BRep" }];
    useFakeRenderWindow();
    request.mockImplementation(async () => {
      await Promise.resolve();
      return { exploded_bounds: [] };
    });
    const store = useHybridViewerStore("viewer_1");
    store.explodeFilter.factor = 1;
    store.explodeFilter.appliedFactor = 1;

    await store.applyAllFiltersFromState();

    const { viewer } = viewer_schemas.opengeodeweb_viewer;

    expect(sentTo(request, viewer.explode)).toStrictEqual(["viewer_1"]);
    expect(sentTo(request, viewer.update_camera)).toStrictEqual(["viewer_1"]);
  });

  test("a project saved without tools loads with their default state", async () => {
    const store = useHybridViewerStore("viewer_1");
    store.shrinkFilter.appliedFactor = SHRINK_FACTOR;
    store.clippingFilter.applied = true;
    store.gridScale = true;

    await store.importStores({});

    expect(store.shrinkFilter.appliedFactor).toBeUndefined();
    expect(store.clippingFilter.applied).toBe(false);
    expect(store.gridScale).toBe(false);
  });

  test("shows the grid scale again only when it was shown", async () => {
    const request = await showViewers();
    const store = useHybridViewerStore("viewer_1");
    request.mockClear();
    await store.applyAllFiltersFromState();

    expect(request).not.toHaveBeenCalled();

    store.gridScale = true;
    await store.applyAllFiltersFromState();

    expect(sentTo(request, viewer_schemas.opengeodeweb_viewer.viewer.grid_scale)).toStrictEqual([
      "viewer_1",
    ]);
  });
});
