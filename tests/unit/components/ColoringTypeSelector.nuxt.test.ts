// Third party imports
import { describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

// Local imports
import { mountColoringTypeSelector } from "@ogw_tests/unit/helpers/viewer_options";

vi.setConfig({ testTimeout: 10_000 });
// Vuetify places its overlays from it
vi.stubGlobal("visualViewport", new EventTarget());

describe("coloringTypeSelector", () => {
  test("shows the opacity slider when coloring with an attribute", async () => {
    const wrapper = await mountColoringTypeSelector("vertex");

    expect(wrapper.find('[data-testid="opacitySlider"]').exists()).toBe(true);
  });

  test("hides the opacity slider when the color picker edits it", async () => {
    const wrapper = await mountColoringTypeSelector("constant");

    expect(wrapper.find('[data-testid="opacitySlider"]').exists()).toBe(false);
  });

  test("each style of the list has its feature, and keeps its name", async () => {
    const wrapper = await mountColoringTypeSelector("constant");

    await wrapper.find('[data-testid="coloringStyleSelector"] .v-field').trigger("mousedown");
    await flushPromises();
    const options = [...document.querySelectorAll("[role='option']")];

    expect(options.map((option) => option.getAttribute("aria-label"))).toStrictEqual([
      "Constant",
      "Vertex attribute",
    ]);
    expect(
      options.map((option) => option.querySelector<HTMLElement>("[data-feature]")?.dataset.feature),
    ).toStrictEqual(["dataStyle.coloring.constant", "dataStyle.coloring.vertex"]);

    wrapper.unmount();
  });

  test("the feature of the list is the one it is given", async () => {
    const feature = "dataStyle.coloring.type";
    const wrapper = await mountColoringTypeSelector("constant", feature);

    expect(wrapper.find("[data-feature]").attributes("data-feature")).toBe(feature);

    wrapper.unmount();
  });
});
