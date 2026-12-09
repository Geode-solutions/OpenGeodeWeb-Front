// Third party imports
import { type VueWrapper, flushPromises } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import AttributeRangeSelector from "@ogw_front/components/Viewer/Options/AttributeRangeSelector.vue";
import { vuetify } from "@ogw_tests/utils";

const MINIMUM = 0;

const MAXIMUM = 10;

async function mountSelector(): Promise<VueWrapper> {
  const wrapper = await mountSuspended(AttributeRangeSelector, {
    global: { plugins: [vuetify] },
    props: { minimum: MINIMUM, maximum: MAXIMUM },
  });
  await flushPromises();
  return wrapper;
}

export { MINIMUM, mountSelector };
