// Third party imports
import type { VueWrapper } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { nextTick } from "vue";

// Local imports
import { setupActivePinia, vuetify } from "@ogw_tests/utils";
import Controls from "@ogw_front/components/Viewer/ObjectTree/Base/Controls.vue";

const props = {
  search: "",
  sortType: "name" as const,
  filterOptions: {},
  availableFilterOptions: [],
  isCollapsed: false,
};

async function openSearch(): Promise<VueWrapper> {
  const wrapper = await mountSuspended(Controls, {
    global: { plugins: [vuetify, setupActivePinia()] },
    props,
    attachTo: document.body,
  });
  await wrapper.find('[data-testid="searchObjectsButton"]').trigger("click");
  await nextTick();
  await nextTick();
  return wrapper;
}

export { openSearch };
