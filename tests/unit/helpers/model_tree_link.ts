// Third party imports
import type { VueWrapper } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import { setupActivePinia, vuetify } from "@ogw_tests/utils";
import GlobalObjects from "@ogw_front/components/Viewer/ObjectTree/Views/GlobalObjects.vue";
import { setDataItems } from "@ogw_tests/unit/stores/data_helpers";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

const MODEL = { id: "a", title: "corbi", viewer_object_type: "model", geode_object_type: "BRep" };

// Renders the append slot of one model row and lets the test hover it
const TREE_STUB = {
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

async function mountObjects(): Promise<VueWrapper> {
  const pinia = setupActivePinia();
  setDataItems([]);
  const treeviewStore = useTreeviewStore();
  treeviewStore.addItem("BRep", "corbi", "a", "geode-a", "model");
  const wrapper = await mountSuspended(GlobalObjects, {
    global: {
      plugins: [vuetify, pinia],
      stubs: { CommonTreeView: TREE_STUB, ObjectTreeControls: true },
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

export { expandButtonColor, mountObjects };
