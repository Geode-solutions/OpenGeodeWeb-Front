// Third party imports
import { describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

// Local imports
import {
  IMAGE_ID,
  IMAGE_OPACITY,
  mountImageOptions,
} from "@ogw_tests/unit/helpers/context_menu_options";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

vi.setConfig({ testTimeout: 10_000 });

const NEW_OPACITY = 0.25;

describe("image options", () => {
  test("shows the visibility and the opacity of the image", async () => {
    const wrapper = await mountImageOptions(true);

    expect(wrapper.getComponent({ name: "VSwitch" }).props("modelValue")).toBe(true);
    expect(wrapper.getComponent({ name: "VSlider" }).props("modelValue")).toBe(IMAGE_OPACITY);
  });

  test("hides the opacity of a hidden image", async () => {
    const wrapper = await mountImageOptions(false);

    expect(wrapper.findComponent({ name: "VSlider" }).exists()).toBe(false);
  });

  test("changes the visibility of the image", async () => {
    const wrapper = await mountImageOptions(true);
    await wrapper.getComponent({ name: "VSwitch" }).setValue(false);
    await flushPromises();

    expect(useDataStyleStore("viewer_1").setImageRemoteVisibility).toHaveBeenCalledWith(
      IMAGE_ID,
      false,
    );
    expect(useHybridViewerStore("viewer_1").remoteRender).toHaveBeenCalledWith();
  });

  test("changes the opacity of the image", async () => {
    const wrapper = await mountImageOptions(true);
    await wrapper.getComponent({ name: "VSlider" }).setValue(NEW_OPACITY);
    await flushPromises();

    expect(useDataStyleStore("viewer_1").setImageRemoteOpacity).toHaveBeenCalledWith(
      IMAGE_ID,
      NEW_OPACITY,
    );
    expect(useHybridViewerStore("viewer_1").remoteRender).toHaveBeenCalledWith();
  });
});
