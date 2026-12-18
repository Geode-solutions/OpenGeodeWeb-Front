import { beforeEach, describe, expect, test, vi } from "vitest";
import { meshLightStyle } from "@ogw_internal/stores/data_style/light/mesh/light_style";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useLightImageOpacity } from "@ogw_internal/stores/data_style/light/image/opacity";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useRemoteImageOpacityStyle } from "@ogw_internal/stores/data_style/remote/image/opacity";
import { useViewerStore } from "@ogw_front/stores/viewer";

vi.setConfig({ testTimeout: 10_000 });

const OPACITY = 0.3;
// Each test styles its own data: the styles cache empties only once the database is observed cleared
const IMAGE = "image";
const STYLED_IMAGE = "styled-image";

describe("light image opacity", () => {
  setupActivePinia();

  beforeEach(async () => {
    await useDataStyleStore("viewer_1").clear();
  });

  test("the image opacity is the opacity of its light actor", () => {
    const setOpacity = vi.spyOn(useHybridViewerStore("viewer_1"), "setOpacity").mockReturnValue();

    useLightImageOpacity("viewer_1").setImageLightOpacity(IMAGE, OPACITY);

    expect(setOpacity.mock.calls).toStrictEqual([[IMAGE, OPACITY]]);
  });

  test("the light image opacity is the one of its light actor", () => {
    vi.spyOn(useHybridViewerStore("viewer_1"), "opacity").mockReturnValue(OPACITY);

    expect(useLightImageOpacity("viewer_1").imageLightOpacity(IMAGE)).toBe(OPACITY);
  });

  test("the image opacity set in the viewer reaches the light view", async () => {
    vi.spyOn(useViewerStore(), "request").mockImplementation(async (_request, callbacks) => {
      await callbacks?.response_function?.({});
    });
    const setOpacity = vi.spyOn(useHybridViewerStore("viewer_1"), "setOpacity").mockReturnValue();

    await useRemoteImageOpacityStyle("viewer_1").setImageRemoteOpacity(IMAGE, OPACITY);

    expect(setOpacity.mock.calls).toStrictEqual([[IMAGE, OPACITY]]);
  });

  test("a restyled image keeps its stored opacity", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(STYLED_IMAGE, {
      visibility: true,
      opacity: OPACITY,
    });

    expect(meshLightStyle("viewer_1", STYLED_IMAGE).opacity).toBe(OPACITY);
  });
});
