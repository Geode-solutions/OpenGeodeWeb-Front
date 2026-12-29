// oxlint-disable vitest/require-mock-type-parameters
import { afterEach, describe, expect, test, vi } from "vitest";

import { afterViewerReset, afterViewersReset } from "@ogw_front/composables/viewer_reset";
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
import { mockAs } from "@ogw_tests/utils";
import { recordRequests } from "@ogw_tests/unit/helpers/viewer_requests";
import { setHighlightColors } from "@ogw_front/utils/highlight_colors";
import { setOrientationOverlay } from "@ogw_tests/unit/helpers/orientation_overlay";
import { setSceneColors } from "@ogw_front/utils/default_styles";
import { useSceneStylePreference } from "@ogw_front/composables/scene_style_preference";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

vi.setConfig({ testTimeout: 10_000 });

type ViewerRequest = Parameters<typeof afterViewerReset>[0];

const { set_background_color, set_highlight_colors, set_orientation_widget, set_text_style } =
  viewer_schemas.opengeodeweb_viewer.viewer;
const BRAND_BACKGROUND = { red: 160, green: 180, blue: 187, alpha: 1 };
const BRAND_TEXT = { red: 31, green: 46, blue: 51, alpha: 1 };
const ORANGE = { red: 244, green: 136, blue: 48 };
const AUBURN = { red: 71, green: 37, blue: 10 };
const BRAND_HIGHLIGHT = {
  color: ORANGE,
  outline_color: AUBURN,
  surfaces_color: ORANGE,
  lines_color: { red: 30, green: 30, blue: 30 },
  corners_color: AUBURN,
};

describe("after a viewer reset", () => {
  afterEach(() => {
    setSceneColors({});
    setHighlightColors(undefined);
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

  test("gives the viewers the app highlight colors once they are reset, not each viewer", async () => {
    setHighlightColors(BRAND_HIGHLIGHT);
    const { request, schemas } = recordRequests();
    await afterViewerReset(request, "viewer_1");

    expect(request).not.toHaveBeenCalled();

    await afterViewersReset(request);

    expect(schemas).toStrictEqual([set_highlight_colors]);
    expect(request).toHaveBeenCalledWith({ schema: set_highlight_colors, params: BRAND_HIGHLIGHT });
  });

  test("the viewers reset does not fail when the viewer rejects the highlight colors", async () => {
    setHighlightColors(BRAND_HIGHLIGHT);
    const request = vi
      .fn<(args: { schema: unknown }) => Promise<unknown>>()
      .mockRejectedValueOnce(new Error("timeout"));

    await expect(afterViewersReset(mockAs<ViewerRequest>(request))).resolves.toBeUndefined();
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

  test("gives the viewer a light text when the user only chose a dark background", async () => {
    useSceneStylePreference().value = { background_color: USER_SCENE_STYLE.background_color };
    const { request, schemas } = recordRequests();
    await afterViewerReset(request, "viewer_1");

    expect(schemas).toStrictEqual([set_background_color, set_text_style]);
    expect(request).toHaveBeenCalledWith({
      schema: set_text_style,
      params: {
        viewer_id: "viewer_1",
        color: { red: 255, green: 255, blue: 255 },
        font_family: "arial",
        opacity: 1,
      },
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
