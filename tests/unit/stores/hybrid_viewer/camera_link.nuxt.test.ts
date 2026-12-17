// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import {
  CAMERA_OPTIONS,
  LINKED_POSITION,
  LINKED_VIEWERS,
  createdViewer,
  linkViewers,
} from "@ogw_tests/unit/helpers/camera_link";
import { mockViewer, sentTo } from "@ogw_tests/unit/helpers/viewers";
import type { Vector3 } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import { disposeViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
import { setupActivePinia } from "@ogw_tests/utils";
import { trackLocalCamera } from "@ogw_internal/stores/hybrid_viewer/camera_follow";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { useHybridViewerCore } from "@ogw_internal/stores/hybrid_viewer/core";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";

const Z_SCALE = 3;
const NEWER_POSITION: Vector3 = [1, 2, 3];

describe("camera link", () => {
  beforeEach(async () => {
    setupActivePinia();
    await linkViewers();
  });

  afterEach(() => {
    for (const viewerId of LINKED_VIEWERS) {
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

  test("the synced camera has reached the linked viewers, once", async () => {
    const request = mockViewer();
    createdViewer("viewer_1").setPosition(...LINKED_POSITION);
    const linkedCamera = createdViewer("viewer_2");
    const store = useHybridViewerStore("viewer_1");

    store.syncRemoteCamera();
    await store.remoteCameraSynced();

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

  test("a camera moved again while it is sent keeps its last position", async () => {
    const request = mockViewer();
    const sourceCamera = createdViewer("viewer_1");
    const linkedCamera = createdViewer("viewer_2");
    trackLocalCamera("viewer_1", sourceCamera);

    const sending = useHybridViewerStore("viewer_1").setCameraOptions(CAMERA_OPTIONS);
    sourceCamera.setPosition(...NEWER_POSITION);
    await sending;

    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        schema: viewer_schemas.opengeodeweb_viewer.viewer.update_camera,
      }),
    );
    expect(useHybridViewerStore("viewer_1").camera_options.position).toStrictEqual(NEWER_POSITION);
    expect(linkedCamera.getPosition()).toStrictEqual(NEWER_POSITION);
  });

  test("a move draws the linked viewers once per frame, with its last position", () => {
    const requestFrame = vi.fn<typeof requestAnimationFrame>(() => 1);
    vi.stubGlobal("requestAnimationFrame", requestFrame);
    const sourceCamera = createdViewer("viewer_1");
    const linkedCamera = createdViewer("viewer_2");
    trackLocalCamera("viewer_1", sourceCamera);
    useHybridViewerStore("viewer_1").is_moving = true;

    sourceCamera.setPosition(...LINKED_POSITION);
    sourceCamera.setPosition(...NEWER_POSITION);

    expect(requestFrame).toHaveBeenCalledExactlyOnceWith(expect.any(Function));
    expect(linkedCamera.getPosition()).not.toStrictEqual(NEWER_POSITION);

    requestFrame.mock.calls[0]?.[0](0);

    expect(linkedCamera.getPosition()).toStrictEqual(NEWER_POSITION);

    useHybridViewerStore("viewer_1").is_moving = false;
    vi.unstubAllGlobals();
  });

  test("a closed viewer no longer listens to its container", () => {
    mockViewer();
    createdViewer("viewer_1");
    const { is_moving } = useHybridViewerCore("viewer_1");
    const container = document.createElement("div");
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    useHybridViewerStore("viewer_1").setContainer({ value: { $el: container } } as never);

    disposeViewerScope("viewer_1");
    container.dispatchEvent(new MouseEvent("mousedown", { button: 0 }));

    expect(is_moving.value).toBe(false);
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
      "camera link from viewer_1 to viewer_2",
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
