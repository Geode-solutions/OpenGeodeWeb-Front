// Third party imports
import { describe, expect, test } from "vitest";
import { VSlider } from "vuetify/components";
import { flushPromises } from "@vue/test-utils";

// Local imports
import { mountSlider } from "@ogw_tests/unit/helpers/time_step_slider";

const LAST_STEP = 2;

describe("timeStepSlider", () => {
  test("renders the slider only for more than one step", async () => {
    const single = await mountSlider([1]);
    const series = await mountSlider([0, 1, LAST_STEP]);

    expect(single.find('[data-testid="timeStepSlider"]').exists()).toBe(false);
    expect(series.find('[data-testid="timeStepSlider"]').exists()).toBe(true);
  });

  test("emits the new step on end", async () => {
    const wrapper = await mountSlider([0, 1, LAST_STEP]);
    wrapper.findComponent(VSlider).vm.$emit("end", LAST_STEP);
    await flushPromises();

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toStrictEqual([LAST_STEP]);
  });
});
