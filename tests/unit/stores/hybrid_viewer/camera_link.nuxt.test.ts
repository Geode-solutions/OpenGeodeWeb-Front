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
import { disposeViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
import { setupActivePinia } from "@ogw_tests/utils";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";

const Z_SCALE = 3;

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
