// oxlint-disable vitest/require-mock-type-parameters
// Third party imports
import type { Component } from "vue";
import type { VueWrapper } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { vi } from "vitest";

// Local imports
import { mockAs, setupActivePinia, vuetify } from "@ogw_tests/utils";
import { MENU_ITEM_STUB } from "@ogw_tests/unit/helpers/context_menu_item";
import { setDataItems } from "@ogw_tests/unit/stores/data_helpers";
import { useBasemapStore } from "@ogw_front/stores/basemap";

const ROUTES_OPACITY = 0.4;

async function mountOptions(component: Component, id: string): Promise<VueWrapper> {
  const pinia = setupActivePinia();
  setDataItems([]);
  const basemapStore = useBasemapStore();
  basemapStore.setOpacity = mockAs<typeof basemapStore.setOpacity>(
    vi.fn().mockResolvedValue(undefined),
  );
  basemapStore.setCrop = mockAs<typeof basemapStore.setCrop>(vi.fn().mockResolvedValue(undefined));
  basemapStore.opacities = { satellite: 1, plan: 1, geology: 1, routes: ROUTES_OPACITY };
  const wrapper = await mountSuspended(component, {
    props: { dataId: id, index: 0 },
    global: { plugins: [vuetify, pinia], stubs: { ViewerContextMenuItem: MENU_ITEM_STUB } },
  });
  return wrapper;
}

export { mountOptions };
