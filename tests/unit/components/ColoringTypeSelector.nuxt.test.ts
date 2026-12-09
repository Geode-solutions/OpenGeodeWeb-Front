// Third party imports
import { describe, expect, test } from "vitest";

// Local imports
import { mountSelector } from "@ogw_tests/unit/helpers/coloring_type_selector";

describe("coloringTypeSelector", () => {
  test("shows the opacity slider when coloring with an attribute", async () => {
    const wrapper = await mountSelector("vertex");

    expect(wrapper.find('[data-testid="opacitySlider"]').exists()).toBe(true);
  });

  test("hides the opacity slider when the color picker edits it", async () => {
    const wrapper = await mountSelector("constant");

    expect(wrapper.find('[data-testid="opacitySlider"]').exists()).toBe(false);
  });
});
