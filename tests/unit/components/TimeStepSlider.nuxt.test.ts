// Third party imports
import { describe, expect, test } from "vitest";
import { VSlider } from "vuetify/components";
import { flushPromises } from "@vue/test-utils";

// Local imports
import { mountTimeStepSlider } from "@ogw_tests/unit/helpers/viewer_options";

const LAST_STEP = 2;

describe("timeStepSlider", () => {
  test("renders the slider only for more than one step", async () => {
    const single = await mountTimeStepSlider([1]);
    const series = await mountTimeStepSlider([0, 1, LAST_STEP]);

    expect(single.find('[data-testid="timeStepSlider"]').exists()).toBe(false);
    expect(series.find('[data-testid="timeStepSlider"]').exists()).toBe(true);
  });

  test("emits the new step on end", async () => {
    const wrapper = await mountTimeStepSlider([0, 1, LAST_STEP]);
    wrapper.findComponent(VSlider).vm.$emit("end", LAST_STEP);
    await flushPromises();

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toStrictEqual([LAST_STEP]);
  });
});
