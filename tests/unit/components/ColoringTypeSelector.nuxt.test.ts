// Third party imports
import { describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

// Local imports
import { DATA_STYLE_FEATURES, coloringFeatureId } from "@ogw_front/utils/data_style_features";
import { COLORING_STYLES } from "@ogw_front/utils/coloring_styles";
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

  test.each([
    [undefined, "dataStyle.coloring"],
    ["type", "dataStyle.coloring.type"],
    ["component", "dataStyle.coloring.component"],
  ] as const)("the coloring of %s has its own feature", async (scope, feature) => {
    const wrapper = await mountColoringTypeSelector("constant", scope);

    expect(wrapper.find("[data-feature]").attributes("data-feature")).toBe(feature);

    wrapper.unmount();
  });

  test("every coloring style is a feature", () => {
    const ids = DATA_STYLE_FEATURES.map(({ id }) => id);
    const styles = Object.values(COLORING_STYLES).map(({ value }) => coloringFeatureId(value));

    expect(ids).toStrictEqual(expect.arrayContaining(styles));
  });
});
