// oxlint-disable vitest/require-mock-type-parameters
import { afterEach, describe, expect, test, vi } from "vitest";

import {
  disposeViewerScope,
  isViewerScopeAlive,
  runInViewerScope,
} from "@ogw_internal/stores/viewers/viewer_scope";
import {
  setOrientationMarkerVisibility,
  useOrientationMarkerVisible,
} from "@ogw_front/composables/orientation_overlay";
import { USER_SCENE_STYLE } from "@ogw_tests/unit/helpers/scene_style";
import { afterViewerReset } from "@ogw_front/composables/viewer_reset";
import { mockAs } from "@ogw_tests/utils";
import { recordRequests } from "@ogw_tests/unit/helpers/viewer_requests";
import { setOrientationOverlay } from "@ogw_tests/unit/helpers/orientation_overlay";
import { setSceneColors } from "@ogw_front/utils/default_styles";
import { useSceneStylePreference } from "@ogw_front/composables/scene_style_preference";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

vi.setConfig({ testTimeout: 10_000 });

type ViewerRequest = Parameters<typeof afterViewerReset>[0];

const { set_background_color, set_orientation_widget, set_text_style } =
  viewer_schemas.opengeodeweb_viewer.viewer;
const BRAND_BACKGROUND = { red: 160, green: 180, blue: 187, alpha: 1 };
const BRAND_TEXT = { red: 31, green: 46, blue: 51, alpha: 1 };

describe("after a viewer reset", () => {
  afterEach(() => {
    setSceneColors({});
    setOrientationOverlay(false);
    useSceneStylePreference().value = {};
  });

  test("leaves the viewer as is for an app without scene colors nor overlay", async () => {
    const { request } = recordRequests();
    await afterViewerReset(request, "viewer_1");

    expect(request).not.toHaveBeenCalled();
  });

  test("gives the viewer the app scene colors, then hides its marker", async () => {
    setSceneColors({ background: BRAND_BACKGROUND, text: BRAND_TEXT });
    setOrientationOverlay(true);
    const { request, schemas } = recordRequests();
    await afterViewerReset(request, "viewer_1");

    expect(schemas).toStrictEqual([set_background_color, set_text_style, set_orientation_widget]);
    expect(request).toHaveBeenCalledWith({
      schema: set_background_color,
      params: { viewer_id: "viewer_1", color: { red: 160, green: 180, blue: 187 } },
    });
    expect(request).toHaveBeenCalledWith({
      schema: set_text_style,
      params: {
        viewer_id: "viewer_1",
        color: { red: 31, green: 46, blue: 51 },
        font_family: "arial",
        opacity: 1,
      },
    });
  });

  test("hides the marker even when the viewer rejects the scene colors", async () => {
    setSceneColors({ background: BRAND_BACKGROUND });
    setOrientationOverlay(true);
    const request = vi
      .fn<(args: { schema: unknown }) => Promise<unknown>>()
      .mockRejectedValueOnce(new Error("timeout"))
      .mockResolvedValue({});

    await expect(
      afterViewerReset(mockAs<ViewerRequest>(request), "viewer_1"),
    ).resolves.toBeUndefined();
    expect(request.mock.calls.map(([args]) => args.schema)).toStrictEqual([
      set_background_color,
      set_orientation_widget,
    ]);
  });

  test("gives the viewer the whole scene style the user chose", async () => {
    useSceneStylePreference().value = USER_SCENE_STYLE;
    const { request, schemas } = recordRequests();
    await afterViewerReset(request, "viewer_1");

    expect(schemas).toStrictEqual([set_background_color, set_text_style, set_orientation_widget]);
    expect(request).toHaveBeenCalledWith({
      schema: set_background_color,
      params: { viewer_id: "viewer_1", color: { red: 10, green: 20, blue: 30 } },
    });
    expect(request).toHaveBeenCalledWith({
      schema: set_text_style,
      params: {
        viewer_id: "viewer_1",
        color: { red: 250, green: 240, blue: 230 },
        font_family: "courier",
        opacity: 0.5,
      },
    });
    expect(request).toHaveBeenCalledWith({
      schema: set_orientation_widget,
      params: { viewer_id: "viewer_1", marker: "compass" },
    });
  });

  test("lets the overlay draw the orientation widget the user chose", async () => {
    useSceneStylePreference().value = USER_SCENE_STYLE;
    setOrientationOverlay(true);
    const { request, schemas } = recordRequests();
    await afterViewerReset(request, "viewer_1");

    expect(schemas).toStrictEqual([set_background_color, set_text_style, set_orientation_widget]);
    expect(request).toHaveBeenCalledWith({
      schema: set_orientation_widget,
      params: { viewer_id: "viewer_1", marker: "none" },
    });
  });

  test("shows the orientation marker again", async () => {
    const { request } = recordRequests();
    await setOrientationMarkerVisibility("viewer_1", false, request);

    expect(useOrientationMarkerVisible("viewer_1").value).toBe(false);

    await afterViewerReset(request, "viewer_1");

    expect(useOrientationMarkerVisible("viewer_1").value).toBe(true);
  });

  test("a viewer closed while its marker is hidden gets no scope again", async () => {
    runInViewerScope("viewer_9", "slice", () => ({}));
    const request = vi.fn(async () => {
      await Promise.resolve();
      disposeViewerScope("viewer_9");
    });

    await setOrientationMarkerVisibility("viewer_9", false, request);

    expect(isViewerScopeAlive("viewer_9")).toBe(false);
    expect(useOrientationMarkerVisible("viewer_9").value).toBe(true);
  });
});
