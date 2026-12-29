// Third party imports
import type { VueWrapper } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import { setupActivePinia, vuetify } from "@ogw_tests/utils";
import ProjectCrs from "@ogw_front/components/ProjectCrs.vue";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { useCrsStore } from "@ogw_front/stores/crs";

const PROJECT_CRS_VIEWER_ID = "viewer_1";

// Mounts the project crs widget without data, once the setup prepared the crs store
async function mountProjectCrsWidget(
  setup: (store: ReturnType<typeof useCrsStore>) => void,
): Promise<VueWrapper> {
  const pinia = setupActivePinia();
  setDataItems([]);
  setup(useCrsStore());
  const wrapper = await mountSuspended(ProjectCrs, {
    props: { viewerId: PROJECT_CRS_VIEWER_ID },
    global: { plugins: [vuetify, pinia] },
  });
  return wrapper;
}

export { PROJECT_CRS_VIEWER_ID, mountProjectCrsWidget };
