// Third party imports
import type { VueWrapper } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import { setupActivePinia, vuetify } from "@ogw_tests/utils";
import Box from "@ogw_front/components/Viewer/ObjectTree/Box.vue";

async function mountBox(props: Record<string, unknown>): Promise<VueWrapper> {
  const pinia = setupActivePinia();
  const wrapper = await mountSuspended(Box, {
    props: { title: "corbi", ...props },
    global: { plugins: [vuetify, pinia] },
  });
  return wrapper;
}

export { mountBox };
