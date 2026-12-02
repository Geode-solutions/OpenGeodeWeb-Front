// Local imports
import type { CameraOptions, Vector3 } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { mockViewer, sentTo } from "@ogw_tests/unit/stores/viewers_helpers";
import { centerCameraOnPosition } from "@ogw_internal/stores/hybrid_viewer/camera";
import { disposeViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
import { setupActivePinia } from "@ogw_tests/utils";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { useHybridViewerCore } from "@ogw_internal/stores/hybrid_viewer/core";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";
import { newInstance as vtkCamera } from "@kitware/vtk.js/Rendering/Core/Camera";

const INITIAL_CAMERA_Z = 100;
const PICKED_X = 20;
const PICKED_Y = 30;
const PICKED_Z = 80;

describe("centerCameraOnPosition helper", () => {
  test("preserves distance along view direction and centers on picked position", () => {
    const camera = vtkCamera();
    camera.setPosition(0, 0, INITIAL_CAMERA_Z);
    camera.setFocalPoint(0, 0, 0);

    const pickedPosition: Vector3 = [PICKED_X, PICKED_Y, PICKED_Z];
    centerCameraOnPosition(camera, pickedPosition);

    expect(camera.getFocalPoint()).toStrictEqual(pickedPosition);
    expect(camera.getPosition()).toStrictEqual([PICKED_X, PICKED_Y, INITIAL_CAMERA_Z]);
    expect(camera.getDirectionOfProjection()).toStrictEqual([0, 0, -1]);
  });

  test("handles undefined inputs gracefully", () => {
    const camera = vtkCamera();
    camera.setPosition(0, 0, INITIAL_CAMERA_Z);
    camera.setFocalPoint(0, 0, 0);

    centerCameraOnPosition(undefined, [1, 2, 3]);
    centerCameraOnPosition(camera, undefined);

    expect(camera.getPosition()).toStrictEqual([0, 0, INITIAL_CAMERA_Z]);
    expect(camera.getFocalPoint()).toStrictEqual([0, 0, 0]);
  });
});

const LINKED_POSITION: Vector3 = [PICKED_X, PICKED_Y, PICKED_Z];
const VIEW_ANGLE = 30;
const FAR_CLIPPING = 200;
const Z_SCALE = 3;
const CAMERA_OPTIONS: CameraOptions = {
  focal_point: [0, 0, 0],
  view_up: [0, 1, 0],
  position: LINKED_POSITION,
  view_angle: VIEW_ANGLE,
  clipping_range: [1, FAR_CLIPPING],
  distance: INITIAL_CAMERA_Z,
};

// A viewer viewer drawing with a real vtk.js camera
function createdViewer(viewerId: string): ReturnType<typeof vtkCamera> {
  const camera = vtkCamera();
  const renderer = {
    getActiveCamera: (): typeof camera => camera,
    getActors: (): never[] => [],
    resetCameraClippingRange: vi.fn<() => void>(),
  };
  const renderWindow = {
    setContainer: vi.fn<() => void>(),
    getContainer: (): undefined => undefined,
    getApiSpecificRenderWindow: (): unknown => ({
      setUseBackgroundImage: vi.fn<() => void>(),
      getReferenceByName: (): undefined => undefined,
    }),
    getRenderer: (): typeof renderer => renderer,
    getRenderWindow: (): { render: () => void } => ({ render: vi.fn<() => void>() }),
    getInteractor: (): { disable: () => void; delete: () => void } => ({
      disable: vi.fn<() => void>(),
      delete: vi.fn<() => void>(),
    }),
    delete: vi.fn<() => void>(),
  };
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  useHybridViewerCore(viewerId).genericRenderWindow.value = renderWindow as never;
  return camera;
}

// Viewer 1 and viewer 2 are linked, viewer 3 is not
async function linkViewers(): Promise<void> {
  const viewers = ["viewer_1", "viewer_2", "viewer_3"];
  // The project import opens its viewers in the viewer
  mockViewer();
  await useViewersStore().importStores({
    viewers: viewers.map((id) => ({ id, name: id, view_id: `view_${id}` })),
    contents: Object.fromEntries(viewers.map((id) => [id, []])),
    links: [{ id: "link_viewer_2", viewerIds: ["viewer_1", "viewer_2"], channels: ["camera"] }],
    lastUsedViewerId: "viewer_1",
    counter: viewers.length,
  });
}

describe("camera link", () => {
  beforeEach(async () => {
    setupActivePinia();
    await linkViewers();
  });

  afterEach(() => {
    for (const viewerId of ["viewer_1", "viewer_2", "viewer_3"]) {
      disposeViewerScope(viewerId);
    }
  });

  test("propagateCamera does not re-propagate", async () => {
    const request = mockViewer();
    createdViewer("viewer_1");
    const linkedCamera = createdViewer("viewer_2");

    await useHybridViewerStore("viewer_1").setCameraOptions(CAMERA_OPTIONS);

    expect(sentTo(request, viewer_schemas.opengeodeweb_viewer.viewer.update_camera)).toStrictEqual([
      "viewer_1",
      "viewer_2",
    ]);
    expect(linkedCamera.getPosition()).toStrictEqual(LINKED_POSITION);
  });

  test("a camera dragged by hand turns the linked viewers", async () => {
    const request = mockViewer();
    const sourceCamera = createdViewer("viewer_1");
    const linkedCamera = createdViewer("viewer_2");
    const container = document.createElement("div");
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    useHybridViewerStore("viewer_1").setContainer({ value: { $el: container } } as never);
    sourceCamera.setPosition(...LINKED_POSITION);

    container.dispatchEvent(new MouseEvent("mousedown", { button: 0 }));
    container.dispatchEvent(new MouseEvent("mousemove"));
    globalThis.dispatchEvent(new MouseEvent("mouseup", { button: 0 }));
    await vi.waitFor(() => {
      expect(
        sentTo(request, viewer_schemas.opengeodeweb_viewer.viewer.update_camera),
      ).toStrictEqual(["viewer_1", "viewer_2"]);
    });

    expect(linkedCamera.getPosition()).toStrictEqual(LINKED_POSITION);
  });

  test("a failing linked viewer is reported, not ignored", async () => {
    mockViewer();
    createdViewer("viewer_1");
    const addError = vi.spyOn(useFeedbackStore(), "add_error");
    vi.spyOn(useHybridViewerStore("viewer_2"), "setCameraOptions").mockRejectedValue(
      new Error("target failed"),
    );
    Object.assign(useHybridViewerStore("viewer_1").camera_options, CAMERA_OPTIONS);

    await useViewersStore().propagateCamera("viewer_1");

    expect(addError).toHaveBeenCalledWith(
      expect.any(Number),
      "camera link from viewer viewer_1 to viewer viewer_2",
      expect.any(String),
      expect.stringContaining("target failed"),
    );
  });

  test("propagateCamera ignores unlinked viewers", async () => {
    const request = mockViewer();
    createdViewer("viewer_1");
    createdViewer("viewer_2");
    const unlinkedCamera = createdViewer("viewer_3");

    await useHybridViewerStore("viewer_3").setCameraOptions(CAMERA_OPTIONS);

    expect(sentTo(request, viewer_schemas.opengeodeweb_viewer.viewer.update_camera)).toStrictEqual([
      "viewer_3",
    ]);
    expect(unlinkedCamera.getPosition()).toStrictEqual(LINKED_POSITION);
  });

  test("propagateCamera keeps the z-scaling of a viewer not shown yet", async () => {
    const request = mockViewer();
    createdViewer("viewer_1");
    const source = useHybridViewerStore("viewer_1");
    Object.assign(source.camera_options, CAMERA_OPTIONS);

    await source.setZScaling(Z_SCALE);

    expect(sentTo(request, viewer_schemas.opengeodeweb_viewer.viewer.set_z_scaling)).toStrictEqual([
      "viewer_1",
      "viewer_2",
    ]);
    expect(useHybridViewerStore("viewer_2").zScale).toBe(Z_SCALE);
  });
});
