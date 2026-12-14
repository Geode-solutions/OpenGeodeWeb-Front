// Third party imports
import { describe, expect, test } from "vitest";

// Local imports
import { mountColoringTypeSelector } from "@ogw_tests/unit/helpers/viewer_options";

describe("coloringTypeSelector", () => {
  test("shows the opacity slider when coloring with an attribute", async () => {
    const wrapper = await mountColoringTypeSelector("vertex");

    expect(wrapper.find('[data-testid="opacitySlider"]').exists()).toBe(true);
  });

  test("hides the opacity slider when the color picker edits it", async () => {
    const wrapper = await mountColoringTypeSelector("constant");

    expect(wrapper.find('[data-testid="opacitySlider"]').exists()).toBe(false);
  });
});
