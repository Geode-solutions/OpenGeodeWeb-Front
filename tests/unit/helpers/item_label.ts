// Third party imports
import type { DisplayItem } from "@ogw_front/composables/virtual_tree";
import type { VueWrapper } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import { LAMBERT, UTM } from "@ogw_tests/unit/helpers/crs";
import { setupActivePinia, vuetify } from "@ogw_tests/utils";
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
    {
      data_id: "local",
      created_at: "3",
      geode_object_type: "PointSet2D",
      default_crs: { name: "points", dimension: 2 },
    },
    // Wells: in native 1D coordinates only, or with a 3D trajectory
    {
      data_id: "wellLocal",
      created_at: "4",
      geode_object_type: "Well",
      default_crs: { name: "points", dimension: 1 },
    },
    {
      data_id: "well3D",
      created_at: "5",
      crs: UTM,
      geode_object_type: "Well",
      default_crs: { name: "position_3D", dimension: 3 },
    },
  ]);
  useCrsStore();
  const wrapper = await mountSuspended(ItemLabel, {
    global: {
      plugins: [vuetify, pinia],
      stubs: { VTooltip: VTooltipStub },
    },
    props: { viewerId: "viewer_1", item: leaf({ id, title: id }), isLeaf: true, showCrs },
  });
  return wrapper;
}

export { VTooltipStub, leaf, mountItemLabelRow };
