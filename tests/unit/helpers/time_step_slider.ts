// Third party imports
import { type VueWrapper, flushPromises } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import TimeStepSlider from "@ogw_front/components/Viewer/Options/TimeStepSlider.vue";
import { vuetify } from "@ogw_tests/utils";

async function mountSlider(timeSteps: number[]): Promise<VueWrapper> {
  const wrapper = await mountSuspended(TimeStepSlider, {
    global: { plugins: [vuetify] },
    props: { timeSteps, modelValue: 0 },
  });
  await flushPromises();
  return wrapper;
}

export { mountSlider };
