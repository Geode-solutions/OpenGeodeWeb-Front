// Third party imports
import type { VueWrapper } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import { setupActivePinia, vuetify } from "@ogw_tests/utils";
import ProjectCrs from "@ogw_front/components/ProjectCrs.vue";
import { setDataItems } from "@ogw_tests/unit/stores/data_helpers";
import { useCrsStore } from "@ogw_front/stores/crs";

async function mountWidget(
  setup: (store: ReturnType<typeof useCrsStore>) => void,
): Promise<VueWrapper> {
  const pinia = setupActivePinia();
  setDataItems([]);
  setup(useCrsStore());
  const wrapper = await mountSuspended(ProjectCrs, { global: { plugins: [vuetify, pinia] } });
  return wrapper;
}

export { mountWidget };
