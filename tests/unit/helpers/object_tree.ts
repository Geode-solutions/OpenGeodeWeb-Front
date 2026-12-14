// Third party imports
import type { VueWrapper } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { nextTick } from "vue";

// Local imports
import { setupActivePinia, viewerProvide, vuetify } from "@ogw_tests/utils";
import Box from "@ogw_front/components/Viewer/ObjectTree/Box.vue";
import Controls from "@ogw_front/components/Viewer/ObjectTree/Base/Controls.vue";

const CONTROLS_PROPS = {
  search: "",
  sortType: "name" as const,
  filterOptions: {},
  availableFilterOptions: [],
  isCollapsed: false,
};

// The viewability rule of a tree whose rows can all be shown in the viewer
function alwaysViewable(): boolean {
  return true;
}

function moveMouse(clientX: number): void {
  document.dispatchEvent(new MouseEvent("mousemove", { clientX }));
}

// Mounts the tree toolbar and opens its search field
async function openSearch(): Promise<VueWrapper> {
  const wrapper = await mountSuspended(Controls, {
    global: { plugins: [vuetify, setupActivePinia()] },
    props: CONTROLS_PROPS,
    attachTo: document.body,
  });
  await wrapper.find('[data-testid="searchObjectsButton"]').trigger("click");
  await nextTick();
  await nextTick();
  return wrapper;
}

async function mountBox(props: Record<string, unknown>): Promise<VueWrapper> {
  const pinia = setupActivePinia();
  const wrapper = await mountSuspended(Box, {
    props: { title: "corbi", ...props },
    global: { provide: viewerProvide, plugins: [vuetify, pinia] },
  });
  return wrapper;
}

export { alwaysViewable, mountBox, moveMouse, openSearch };
