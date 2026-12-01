// Third party imports
import { describe, expect, test, vi } from "vitest";

// The menus import their components: imported first, as in the app, the store has them all
import { useMenuStore } from "@ogw_front/stores/menu";

// Local imports
import { IMAGE_TYPES } from "@ogw_tests/unit/stores/image_style_helpers";
import ImageOptions from "@ogw_front/components/Viewer/Image/ImageOptions.vue";
import ModelEdgesOptions from "@ogw_front/components/Viewer/Generic/Model/EdgesOptions.vue";
import ModelPointsOptions from "@ogw_front/components/Viewer/Generic/Model/PointsOptions.vue";
import ModelStyleOptions from "@ogw_front/components/Viewer/Generic/Model/ModelStyleOptions.vue";
import { setupActivePinia } from "@ogw_tests/utils";

vi.setConfig({ testTimeout: 10_000 });

const MODEL_COMPONENT_VIEWER_TYPES = ["model_component", "model_component_type"] as const;
const MODEL_COMPONENT_MENUS = [
  ["Corner", [ModelStyleOptions]],
  ["Line", [ModelPointsOptions, ModelStyleOptions]],
  ["Surface", [ModelEdgesOptions, ModelPointsOptions, ModelStyleOptions]],
  ["Block", [ModelEdgesOptions, ModelPointsOptions, ModelStyleOptions]],
] as const;

describe("menu store", () => {
  setupActivePinia();

  test.each(IMAGE_TYPES)("a %s only gets the image options", (geode_object_type) => {
    expect(useMenuStore().getMenuItems("image", geode_object_type)).toStrictEqual([ImageOptions]);
  });

  test.each(IMAGE_TYPES)("a %s is no mesh anymore", (geode_object_type) => {
    expect(useMenuStore().getMenuItems("mesh", geode_object_type)).toStrictEqual([]);
  });

  describe.each(MODEL_COMPONENT_VIEWER_TYPES)("%s menu", (viewer_object_type) => {
    test.each(MODEL_COMPONENT_MENUS)("a %s only gets its own options", (componentType, items) => {
      expect(useMenuStore().getMenuItems(viewer_object_type, componentType)).toStrictEqual(items);
    });
  });
});
