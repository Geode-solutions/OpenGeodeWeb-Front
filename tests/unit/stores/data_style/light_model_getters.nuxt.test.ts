import { beforeEach, describe, expect, test, vi } from "vitest";
import { RGB_MAX } from "@ogw_tests/unit/helpers/hybrid_parts";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useLightImageVisibility } from "@ogw_internal/stores/data_style/light/image/visibility";
import { useLightModelPointsSize } from "@ogw_internal/stores/data_style/light/model/points/size";
import { useLightModelTypeColor } from "@ogw_internal/stores/data_style/light/model/common_color";
import { useLightModelTypeVisibility } from "@ogw_internal/stores/data_style/light/model/common_visibility";
import { useLightModelVisibility } from "@ogw_internal/stores/data_style/light/model/visibility";
import { useLightScene } from "@ogw_internal/stores/data_style/light/scene";

vi.setConfig({ testTimeout: 10_000 });

const RED_RGB = { red: RGB_MAX, green: 0, blue: 0 };
const SIZE = 3;
const MODEL = "model";
const COMPONENT = "component";
const IMAGE = "image";

describe("light model, image and scene getters", () => {
  setupActivePinia();

  beforeEach(async () => {
    await useDataStyleStore("viewer_1").clear();
  });

  test("the light model visibility is the one of its light actor", () => {
    vi.spyOn(useHybridViewerStore("viewer_1"), "visibility").mockReturnValue(false);

    expect(useLightModelVisibility("viewer_1").modelLightVisibility(MODEL)).toBe(false);
  });

  test("the light model points size is the one of its light actor", () => {
    vi.spyOn(useHybridViewerStore("viewer_1"), "pointSize").mockReturnValue(SIZE);

    expect(useLightModelPointsSize("viewer_1").modelPointsLightSize(MODEL)).toBe(SIZE);
  });

  test("a component's light color is the one of its light part", () => {
    vi.spyOn(useHybridViewerStore("viewer_1"), "componentColor").mockReturnValue(RED_RGB);

    expect(
      useLightModelTypeColor("viewer_1").modelComponentLightColor(MODEL, COMPONENT),
    ).toStrictEqual(RED_RGB);
  });

  test("a component's light visibility is the one of its light part", () => {
    vi.spyOn(useHybridViewerStore("viewer_1"), "componentVisibility").mockReturnValue(false);

    expect(
      useLightModelTypeVisibility("viewer_1").modelComponentLightVisibility(MODEL, COMPONENT),
    ).toBe(false);
  });

  test("the light image visibility is the one of its light actor", () => {
    vi.spyOn(useHybridViewerStore("viewer_1"), "visibility").mockReturnValue(false);

    expect(useLightImageVisibility("viewer_1").imageLightVisibility(IMAGE)).toBe(false);
  });

  test("the light background color is the one of the light renderer", () => {
    vi.spyOn(useHybridViewerStore("viewer_1"), "backgroundColor").mockReturnValue(RED_RGB);

    expect(useLightScene("viewer_1").sceneLightBackgroundColor()).toStrictEqual(RED_RGB);
  });
});
