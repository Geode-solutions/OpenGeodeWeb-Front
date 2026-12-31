// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { disposeViewerScope, isViewerScopeAlive } from "@ogw_internal/stores/viewers/viewer_scope";
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import { mockViewer, sentTo } from "@ogw_tests/unit/helpers/viewers";
import { CENTER } from "@ogw_tests/unit/helpers/map_camera";
import { Status } from "@ogw_front/utils/status";
import { chosenArea } from "@ogw_tests/unit/helpers/chosen_area";
import { connectedViewer } from "@ogw_tests/unit/helpers/connected_viewer";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { useHybridViewerCore } from "@ogw_internal/stores/hybrid_viewer/core";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const shownViewer = vi.hoisted(() => vi.fn<() => unknown>());

vi.mock(import("@ogw_internal/stores/hybrid_viewer/scene") as Promise<unknown>, async () => {
  const actual = await vi.importActual<Record<string, unknown>>(
    "@ogw_internal/stores/hybrid_viewer/scene",
  );
  const references = { style: {} };
  const { newInstance } = await import("@kitware/vtk.js/Rendering/Core/Renderer");
  const renderer = newInstance();
  const interactor = {
    disable: vi.fn<() => void>(),
    delete: vi.fn<() => void>(),
    onStartAnimation: vi.fn<() => void>(),
    onAnimation: vi.fn<() => void>(),
    onRenderEvent: vi.fn<() => void>(),
    onEndAnimation: vi.fn<() => void>(),
  };
  const renderWindow = {
    getInteractor: (): object => interactor,
    getRenderer: (): object => renderer,
    getRenderWindow: (): object => ({ render: vi.fn<() => void>() }),
    getApiSpecificRenderWindow: (): object => ({ getReferenceByName: (): object => references }),
    delete: vi.fn<() => void>(),
  };
  return { ...actual, createLocalRenderWindow: (): object => renderWindow };
});
vi.mock(import("@ogw_internal/stores/hybrid_viewer/restore") as Promise<unknown>, async () => {
  const actual = await vi.importActual<Record<string, unknown>>(
    "@ogw_internal/stores/hybrid_viewer/restore",
  );
  return { ...actual, shownViewer };
});

vi.setConfig({ testTimeout: 10_000 });

const UPDATE_CAMERA = viewer_schemas.opengeodeweb_viewer.viewer.update_camera;
const KIT_LIGHTS_COUNT = 5;
const KIT_LIGHT_TYPES = Array.from({ length: KIT_LIGHTS_COUNT }, () => "CameraLight");

describe("hybrid viewer init", () => {
  beforeEach(() => {
    disposeViewerScope("viewer_1");
    setupActivePinia();
    shownViewer.mockReturnValue({ view_id: "1", content: [] });
  });

  test("the light view is lit by the light kit of the viewer", async () => {
    const hybridViewerStore = connectedViewer();

    await hybridViewerStore.initHybridViewer();

    const renderer = useHybridViewerCore("viewer_1").genericRenderWindow.value?.getRenderer();

    const lightTypes = renderer?.getLights().map((light) => light.getLightType());

    expect(lightTypes).toStrictEqual(KIT_LIGHT_TYPES);

    disposeViewerScope("viewer_1");
  });

  test("an empty viewer opened on the map of a chosen area looks at it", async () => {
    const hybridViewerStore = connectedViewer();
    const request = mockViewer();
    setDataItems([]);
    useCrsStore().setChosenArea(chosenArea());

    await hybridViewerStore.initHybridViewer();

    expect(sentTo(request, UPDATE_CAMERA)).toStrictEqual(["viewer_1"]);
    // The local camera is the one sent: the first drag starts from it
    expect(hybridViewerStore.camera_options.focal_point).toStrictEqual(CENTER);

    disposeViewerScope("viewer_1");
  });

  test("an empty viewer without a chosen area leaves the camera alone", async () => {
    const hybridViewerStore = connectedViewer();
    const request = mockViewer();

    await hybridViewerStore.initHybridViewer();

    expect(sentTo(request, UPDATE_CAMERA)).toStrictEqual([]);

    disposeViewerScope("viewer_1");
  });

  test("a viewer closed while it connects creates no view", async () => {
    const viewerStore = useViewerStore();
    viewerStore.ws_connect = mockAs<typeof viewerStore.ws_connect>(
      vi.fn<() => Promise<void>>(async () => {
        await Promise.resolve();
        disposeViewerScope("viewer_1");
      }),
    );
    const hybridViewerStore = useHybridViewerStore("viewer_1");

    await hybridViewerStore.initHybridViewer();

    expect(shownViewer).not.toHaveBeenCalled();
    expect(hybridViewerStore.viewStream).toBeUndefined();
  });

  test("a viewer closed while it is restored does not come back", async () => {
    const hybridViewerStore = connectedViewer();
    const request = mockViewer();
    // The close happens while the z-scaling, the first restored step, is sent
    hybridViewerStore.zScale = 2;
    request.mockImplementationOnce(async () => {
      await Promise.resolve();
      disposeViewerScope("viewer_1");
      return {};
    });

    await hybridViewerStore.initHybridViewer();

    expect(isViewerScopeAlive("viewer_1")).toBe(false);
    expect(hybridViewerStore.status).not.toBe(Status.CREATED);
  });

  test("a viewer whose restore fails is created anyway, and the failure is reported", async () => {
    const hybridViewerStore = connectedViewer();
    hybridViewerStore.zScale = 2;
    mockViewer().mockRejectedValue(new Error("request failed"));

    await hybridViewerStore.initHybridViewer();

    expect(hybridViewerStore.status).toBe(Status.CREATED);
    expect(useFeedbackStore().feedbacks.length).toBeGreaterThan(0);

    disposeViewerScope("viewer_1");
  });
});
