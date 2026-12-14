// Third party imports
import type { VueWrapper } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { vi } from "vitest";

// Local imports
import { mockAs, setupActivePinia, viewerProvide, vuetify } from "@ogw_tests/utils";
import GlobalObjects from "@ogw_front/components/Viewer/ObjectTree/Views/GlobalObjects.vue";
import { LAMBERT } from "@ogw_tests/unit/helpers/crs";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

const MODEL = { id: "a", title: "corbi", viewer_object_type: "model", geode_object_type: "BRep" };

// Exposes the items it gets and lets the test click rows
const BASEMAP_TREE_STUB = {
  name: "CommonTreeView",
  props: ["items", "selected"],
  emits: ["update:selected", "contextmenu"],
  template: `<div>
    <button data-testid='planRow' @click="$emit('contextmenu', { event: $event, item: { id: 'basemap:plan' } })" />
    <button data-testid='routesEye' @click="$emit('update:selected', [...selected, 'basemap:routes'])" />
  </div>`,
};

// Renders the append slot of one model row and lets the test hover it
const MODEL_TREE_STUB = {
  name: "CommonTreeView",
  props: ["items", "selected", "linked"],
  emits: ["hover:enter", "hover:leave"],
  setup(): { model: typeof MODEL } {
    return { model: MODEL };
  },
  template: `<div>
    <button data-testid='modelRow'
      @mouseenter="$emit('hover:enter', { item: model })"
      @mouseleave="$emit('hover:leave', { item: model })" />
    <slot name="append" :item="model" />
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
  const dataStyleStore = useDataStyleStore("viewer_1");
  dataStyleStore.setVisibility = mockAs<typeof dataStyleStore.setVisibility>(
    vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  );
  const hybridViewerStore = useHybridViewerStore("viewer_1");
  hybridViewerStore.remoteRender = mockAs<typeof hybridViewerStore.remoteRender>(
    vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  );
  const wrapper = await mountSuspended(GlobalObjects, {
    global: {
      provide: viewerProvide,
      plugins: [vuetify, pinia],
      stubs: { CommonTreeView: BASEMAP_TREE_STUB, ObjectTreeControls: true },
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

async function mountObjects(): Promise<VueWrapper> {
  const pinia = setupActivePinia();
  setDataItems([]);
  const treeviewStore = useTreeviewStore("viewer_1");
  treeviewStore.addItem("BRep", "corbi", "a", "geode-a", "model");
  const wrapper = await mountSuspended(GlobalObjects, {
    global: {
      provide: viewerProvide,
      plugins: [vuetify, pinia],
      stubs: { CommonTreeView: MODEL_TREE_STUB, ObjectTreeControls: true },
    },
  });
  return wrapper;
}

function expandButtonColor(wrapper: VueWrapper): unknown {
  const button = wrapper
    .findAllComponents({ name: "VBtn" })
    .find((btn) => btn.attributes("data-testid") === "expandModelComponentsButton");
  return button?.props("color");
}

export { expandButtonColor, mountObjects, mountTree, treeItems, treeSelection };
