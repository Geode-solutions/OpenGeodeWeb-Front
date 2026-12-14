// Third party imports
import type { DisplayItem } from "@ogw_front/composables/virtual_tree";
import type { VueWrapper } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import { LAMBERT, UTM } from "@ogw_tests/unit/helpers/crs";
import { setupActivePinia, viewerProvide, vuetify } from "@ogw_tests/utils";
import ItemLabel from "@ogw_front/components/Viewer/ObjectTree/Base/ItemLabel.vue";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { useCrsStore } from "@ogw_front/stores/crs";

const VTooltipStub = {
  template: '<div><slot name="activator" :props="{}" /><slot /></div>',
};

function leaf(raw: Record<string, unknown>): DisplayItem {
  return {
    raw,
    id: raw.id,
    depth: 0,
    isOpen: false,
    isActive: false,
    isLeaf: true,
    isExpandable: false,
  };
}

// A pinia per row: the crs store reads the data when it is created
async function mountItemLabelRow(id: string, showCrs = true): Promise<VueWrapper> {
  const pinia = setupActivePinia();
  setDataItems([
    { data_id: "a", created_at: "1", crs: LAMBERT },
    { data_id: "b", created_at: "2", crs: UTM },
    { data_id: "local", created_at: "3" },
  ]);
  useCrsStore();
  const wrapper = await mountSuspended(ItemLabel, {
    global: {
      provide: viewerProvide,
      plugins: [vuetify, pinia],
      stubs: { VTooltip: VTooltipStub },
    },
    props: { item: leaf({ id, title: id }), isLeaf: true, showCrs },
  });
  return wrapper;
}

export { VTooltipStub, leaf, mountItemLabelRow };
