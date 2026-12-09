// oxlint-disable vitest/require-mock-type-parameters
// Third party imports
import type { VueWrapper } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { vi } from "vitest";

// Local imports
import { mockAs, setupActivePinia, vuetify } from "@ogw_tests/utils";
import GlobalObjects from "@ogw_front/components/Viewer/ObjectTree/Views/GlobalObjects.vue";
import { setDataItems } from "@ogw_tests/unit/stores/data_helpers";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

const LAMBERT = { authority: "EPSG", code: "2154", name: "RGF93 v1 / Lambert-93" };

// Exposes the items it gets and lets the test click rows
const TREE_STUB = {
  name: "CommonTreeView",
  props: ["items", "selected"],
  emits: ["update:selected", "contextmenu"],
  template: `<div>
    <button data-testid='planRow' @click="$emit('contextmenu', { event: $event, item: { id: 'basemap:plan' } })" />
    <button data-testid='routesEye' @click="$emit('update:selected', [...selected, 'basemap:routes'])" />
  </div>`,
};

async function mountTree(withCrs: boolean): Promise<VueWrapper> {
  const pinia = setupActivePinia();
  // A data in the project CRS: the basemap has something to lie under
  const items: { id: string; created_at: string; crs: typeof LAMBERT }[] = [];
  if (withCrs) {
    items.push({ id: "a", created_at: "1", crs: LAMBERT });
  }
  setDataItems(items);
  useCrsStore();
  // Calls through: without displayed data, a build only clears the basemap
  vi.spyOn(useBasemapStore(), "setMaps");
  const dataStyleStore = useDataStyleStore();
  dataStyleStore.setVisibility = mockAs<typeof dataStyleStore.setVisibility>(
    vi.fn().mockResolvedValue(undefined),
  );
  const hybridViewerStore = useHybridViewerStore();
  hybridViewerStore.remoteRender = mockAs<typeof hybridViewerStore.remoteRender>(
    vi.fn().mockResolvedValue(undefined),
  );
  const wrapper = await mountSuspended(GlobalObjects, {
    global: {
      plugins: [vuetify, pinia],
      stubs: { CommonTreeView: TREE_STUB, ObjectTreeControls: true },
    },
  });
  return wrapper;
}

function treeItems(wrapper: VueWrapper): { id: string }[] {
  return mockAs<{ id: string }[]>(wrapper.getComponent({ name: "CommonTreeView" }).props("items"));
}

function treeSelection(wrapper: VueWrapper): string[] {
  return mockAs<string[]>(wrapper.getComponent({ name: "CommonTreeView" }).props("selected"));
}

export { mountTree, treeItems, treeSelection };
