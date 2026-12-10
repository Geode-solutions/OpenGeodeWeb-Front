// Third party imports
import { describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

// Local imports
import CropOptions from "@ogw_front/components/Viewer/Basemap/CropOptions.vue";
import OpacityOptions from "@ogw_front/components/Viewer/Basemap/OpacityOptions.vue";
import { mountBasemapOptions } from "@ogw_tests/unit/helpers/context_menu_options";
import { useBasemapStore } from "@ogw_front/stores/basemap";

vi.setConfig({ testTimeout: 10_000 });

const ROUTES_PERCENT = 40;
const NEW_PERCENT = 70;
const NEW_OPACITY = 0.7;

describe("basemap context menus", () => {
  test("the opacity of a map follows its own value, in percent", async () => {
    const wrapper = await mountBasemapOptions(OpacityOptions, "basemap:routes");
    const slider = wrapper.getComponent({ name: "VSlider" });

    expect(slider.props("modelValue")).toBe(ROUTES_PERCENT);

    await slider.setValue(NEW_PERCENT);
    await flushPromises();

    expect(useBasemapStore().setOpacity).toHaveBeenCalledWith("routes", NEW_OPACITY);
  });

  test("a map menu crops that map only", async () => {
    const wrapper = await mountBasemapOptions(CropOptions, "basemap:routes");
    const crop = wrapper.getComponent({ name: "VSwitch" });

    expect(crop.props("modelValue")).toBe(false);

    await crop.setValue(true);
    await flushPromises();

    expect(useBasemapStore().setCrop).toHaveBeenCalledWith(true, ["routes"]);
  });

  test("the basemap category crops every map, mixed when the maps differ", async () => {
    const wrapper = await mountBasemapOptions(CropOptions, "basemap");
    useBasemapStore().crop = { satellite: false, plan: false, geology: false, routes: true };
    await flushPromises();
    const crop = wrapper.getComponent({ name: "VSwitch" });

    expect(crop.props("indeterminate")).toBe(true);

    await crop.setValue(true);
    await flushPromises();

    expect(useBasemapStore().setCrop).toHaveBeenCalledWith(true, [
      "satellite",
      "plan",
      "geology",
      "routes",
    ]);
  });
});
