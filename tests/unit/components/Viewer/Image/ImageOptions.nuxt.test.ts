// oxlint-disable vitest/require-mock-type-parameters
import { IMAGE_ID, OPACITY, mountOptions } from "@ogw_tests/unit/helpers/image_options";
import { describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

vi.setConfig({ testTimeout: 10_000 });

const NEW_OPACITY = 0.25;

describe("image options", () => {
  test("shows the visibility and the opacity of the image", async () => {
    const wrapper = await mountOptions(true);

    expect(wrapper.getComponent({ name: "VSwitch" }).props("modelValue")).toBe(true);
    expect(wrapper.getComponent({ name: "VSlider" }).props("modelValue")).toBe(OPACITY);
  });

  test("hides the opacity of a hidden image", async () => {
    const wrapper = await mountOptions(false);

    expect(wrapper.findComponent({ name: "VSlider" }).exists()).toBe(false);
  });

  test("changes the visibility of the image", async () => {
    const wrapper = await mountOptions(true);
    await wrapper.getComponent({ name: "VSwitch" }).setValue(false);
    await flushPromises();

    expect(useDataStyleStore().setImageVisibility).toHaveBeenCalledWith(IMAGE_ID, false);
    expect(useHybridViewerStore().remoteRender).toHaveBeenCalledWith();
  });

  test("changes the opacity of the image", async () => {
    const wrapper = await mountOptions(true);
    await wrapper.getComponent({ name: "VSlider" }).setValue(NEW_OPACITY);
    await flushPromises();

    expect(useDataStyleStore().setImageOpacity).toHaveBeenCalledWith(IMAGE_ID, NEW_OPACITY);
    expect(useHybridViewerStore().remoteRender).toHaveBeenCalledWith();
  });
});
