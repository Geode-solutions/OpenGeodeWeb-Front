// Third party imports
import { type Mock, afterEach, describe, expect, test, vi } from "vitest";

// Local imports
import { Status } from "@ogw_front/utils/status";
import { disposeViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
import { mockAs } from "@ogw_tests/utils";
import { mockViewer } from "@ogw_tests/unit/helpers/viewers";
import { useHybridViewerCore } from "@ogw_internal/stores/hybrid_viewer/core";
import { useHybridViewerViewport } from "@ogw_internal/stores/hybrid_viewer/viewport";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const WIDTH = 800.4;
const HEIGHT = 600.6;
const ROUNDED_WIDTH = 800;
const ROUNDED_HEIGHT = 601;

type SetSize = (width: number, height: number) => void;

// A created viewer, with the view stream of its own view
function createdViewer(viewerId: string): Mock<SetSize> {
  const core = useHybridViewerCore(viewerId);
  core.status.value = Status.CREATED;
  const renderWindow = {
    getApiSpecificRenderWindow: (): unknown => ({
      getCanvas: (): HTMLCanvasElement => document.createElement("canvas"),
      setSize: vi.fn<SetSize>(),
    }),
    getRenderWindow: (): { render: () => void } => ({ render: vi.fn<() => void>() }),
    getInteractor: (): { disable: () => void; delete: () => void } => ({
      disable: vi.fn<() => void>(),
      delete: vi.fn<() => void>(),
    }),
    delete: vi.fn<() => void>(),
  };
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  core.genericRenderWindow.value = renderWindow as never;
  const setSize = vi.fn<SetSize>();
  core.viewStream.value = {
    setSize,
    onImageReady: vi.fn<() => void>(),
    get: (): { imageDecodingPool: [] } => ({ imageDecodingPool: [] }),
    delete: vi.fn<() => void>(),
  };
  return setSize;
}

describe("hybrid viewer resize", () => {
  afterEach(() => {
    disposeViewerScope("viewer_1");
    disposeViewerScope("viewer_2");
  });

  test("stores the rounded view size used as the default screenshot size", async () => {
    const viewerStore = useViewerStore();
    viewerStore.status = Status.CONNECTED;
    mockViewer();
    createdViewer("viewer_1");

    await useHybridViewerViewport("viewer_1").resize(WIDTH, HEIGHT);

    expect(viewerStore.view_size_of("viewer_1")).toStrictEqual({
      width: ROUNDED_WIDTH,
      height: ROUNDED_HEIGHT,
    });
  });

  test("resize targets its own view", async () => {
    useViewerStore().status = Status.CONNECTED;
    const request = mockViewer();
    const firstSetSize = createdViewer("viewer_1");
    const secondSetSize = createdViewer("viewer_2");

    await useHybridViewerViewport("viewer_2").resize(WIDTH, HEIGHT);

    expect(secondSetSize).toHaveBeenCalledExactlyOnceWith(WIDTH, HEIGHT);
    expect(firstSetSize).not.toHaveBeenCalled();
    // The only request renders the resized view
    expect(request.mock.calls.map(([sent]) => sent)).toStrictEqual([
      {
        schema: viewer_schemas.opengeodeweb_viewer.viewer.render,
        params: { viewer_id: "viewer_2" },
      },
    ]);
  });

  test("a viewer closed while it is resized stops its resize", async () => {
    useViewerStore().status = Status.CONNECTED;
    const request = mockViewer();
    createdViewer("viewer_1");

    const resized = useHybridViewerViewport("viewer_1").resize(WIDTH, HEIGHT);
    disposeViewerScope("viewer_1");

    await expect(resized).resolves.toBeUndefined();
    expect(request).not.toHaveBeenCalled();
  });
});

describe("hybrid viewer close", () => {
  test("a closed viewer releases its view", () => {
    const releaseView = vi.fn<() => void>();
    useHybridViewerCore("viewer_1").viewStream.value = {
      setSize: vi.fn<SetSize>(),
      onImageReady: vi.fn<() => void>(),
      get: (): { imageDecodingPool: [] } => ({ imageDecodingPool: [] }),
      delete: releaseView,
    };

    disposeViewerScope("viewer_1");

    expect(releaseView).toHaveBeenCalledExactlyOnceWith();
  });

  test("a closed viewer stops its interactor before releasing its render window", () => {
    const interactor = { disable: vi.fn<() => void>(), delete: vi.fn<() => void>() };
    const releaseWindow = vi.fn<() => void>();
    const holder = useHybridViewerCore("viewer_1").genericRenderWindow;
    holder.value = mockAs<typeof holder.value>({
      getInteractor: (): typeof interactor => interactor,
      delete: releaseWindow,
    });

    disposeViewerScope("viewer_1");

    // A move animated after the close must not render the deleted window, nor its timers find it
    expect(interactor.disable).toHaveBeenCalledExactlyOnceWith();
    expect(interactor.delete).toHaveBeenCalledExactlyOnceWith();
    expect(releaseWindow).toHaveBeenCalledExactlyOnceWith();
    // The render window still unbinds the interactor from its container when it is released
    expect(releaseWindow).toHaveBeenCalledBefore(interactor.delete);
    expect(holder.value).toBeUndefined();
  });
});
