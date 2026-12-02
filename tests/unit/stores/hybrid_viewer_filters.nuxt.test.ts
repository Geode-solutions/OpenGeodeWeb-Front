// Local imports
import { DATA_ID, mockViewer, sentTo } from "@ogw_tests/unit/stores/viewers_helpers";
// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import { disposeViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
import { useHybridViewerCore } from "@ogw_internal/stores/hybrid_viewer/core";
import { useHybridViewerFilters } from "@ogw_internal/stores/hybrid_viewer/filters";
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
    contents: {},
    links: [],
    lastUsedViewerId: "viewer_1",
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
});
