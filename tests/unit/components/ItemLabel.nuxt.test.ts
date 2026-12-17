// Third party imports
import { describe, expect, test, vi } from "vitest";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { ref } from "vue";

// Local imports
import { VTooltipStub, leaf, mountItemLabelRow } from "@ogw_tests/unit/helpers/item_label";
import { mockAs, setupActivePinia, vuetify } from "@ogw_tests/utils";
import ItemLabel from "@ogw_front/components/Viewer/ObjectTree/Base/ItemLabel.vue";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDataStore } from "@ogw_front/stores/data";

vi.setConfig({ testTimeout: 10_000 });

const DATA_ID_LENGTH = 32;
const DATA_ID = "a".repeat(DATA_ID_LENGTH);
const GEODE_ID = "01a08187-2c4c-7e64-85c5-52c3439f0626";

// The stored item is only read once the tooltip opens
const OpenTooltipStub = {
  emits: ["update:modelValue"],
  mounted(this: { $emit: (event: "update:modelValue", value: boolean) => void }): void {
    this.$emit("update:modelValue", true);
  },
  template: VTooltipStub.template,
};

describe("item label tooltip", () => {
  const pinia = setupActivePinia();

  test("shows the geode id, not the data id", async () => {
    const wrapper = await mountSuspended(ItemLabel, {
      global: {
        plugins: [vuetify, pinia],
        stubs: { VTooltip: VTooltipStub },
      },
      props: {
        viewerId: "viewer_1",
        item: leaf({ id: DATA_ID, geode_id: GEODE_ID, title: "cube" }),
        isLeaf: true,
      },
    });

    expect(wrapper.get('[data-testid="tooltipIdValue"]').text()).toBe(GEODE_ID);
    expect(wrapper.find(`[data-testid="treeRow-${DATA_ID}"]`).exists()).toBe(true);
  });

  test("a group node has no ID row", async () => {
    const wrapper = await mountSuspended(ItemLabel, {
      global: {
        plugins: [vuetify, pinia],
        stubs: { VTooltip: VTooltipStub },
      },
      props: {
        viewerId: "viewer_1",
        item: leaf({ id: "EdgedCurve3D", title: "EdgedCurve3D", children: [] }),
        isLeaf: true,
      },
    });

    expect(wrapper.find('[data-testid="tooltipIdValue"]').exists()).toBe(false);
  });

  test("shows the crs and asks for an edit when enabled", async () => {
    const LAMBERT = { authority: "EPSG", code: "2154", name: "RGF93 v1 / Lambert-93" };
    const dataStore = useDataStore();
    dataStore.refItem = mockAs<typeof dataStore.refItem>(
      vi.fn<() => unknown>().mockReturnValue(ref({ data_id: DATA_ID, crs: LAMBERT })),
    );
    const crsStore = useCrsStore();
    crsStore.enableCrsEdit();
    const wrapper = await mountSuspended(ItemLabel, {
      global: {
        plugins: [vuetify, pinia],
        stubs: { VTooltip: OpenTooltipStub },
      },
      props: {
        viewerId: "viewer_1",
        item: leaf({ id: DATA_ID, geode_id: GEODE_ID, title: "cube" }),
        isLeaf: true,
        showCrs: true,
      },
    });

    expect(wrapper.get('[data-testid="tooltipCrsValue"]').text()).toContain("EPSG:2154");

    await wrapper.get('[data-testid="editCrsBtn"]').trigger("click");

    expect(crsStore.crsEditRequest).toBe(DATA_ID);
  });

  test("does not read the stored item while the tooltip is closed", async () => {
    const dataStore = useDataStore();
    const refItem = vi.fn<() => unknown>().mockReturnValue(ref({ data_id: DATA_ID }));
    dataStore.refItem = mockAs<typeof dataStore.refItem>(refItem);
    await mountSuspended(ItemLabel, {
      global: {
        plugins: [vuetify, pinia],
        stubs: { VTooltip: VTooltipStub },
      },
      props: {
        viewerId: "viewer_1",
        item: leaf({ id: DATA_ID, geode_id: GEODE_ID, title: "cube" }),
        isLeaf: true,
        showCrs: true,
      },
    });

    expect(refItem).not.toHaveBeenCalled();
  });

  test("has no crs row without showCrs", async () => {
    const wrapper = await mountSuspended(ItemLabel, {
      global: {
        plugins: [vuetify, pinia],
        stubs: { VTooltip: VTooltipStub },
      },
      props: {
        viewerId: "viewer_1",
        item: leaf({ id: DATA_ID, geode_id: GEODE_ID, title: "cube" }),
        isLeaf: true,
      },
    });

    expect(wrapper.find('[data-testid="tooltipCrsValue"]').exists()).toBe(false);
  });

  test("follows the item when the row is reused for another data", async () => {
    const LAMBERT = { authority: "EPSG", code: "2154", name: "RGF93 v1 / Lambert-93" };
    const OTHER_ID = "b".repeat(DATA_ID_LENGTH);
    const items: Record<string, unknown> = {
      [DATA_ID]: { data_id: DATA_ID },
      [OTHER_ID]: { data_id: OTHER_ID, crs: LAMBERT },
    };
    const dataStore = useDataStore();
    dataStore.refItem = mockAs<typeof dataStore.refItem>(
      vi.fn<(id: string) => unknown>().mockImplementation((id) => ref(items[id])),
    );
    const wrapper = await mountSuspended(ItemLabel, {
      global: {
        plugins: [vuetify, pinia],
        stubs: { VTooltip: OpenTooltipStub },
      },
      props: {
        viewerId: "viewer_1",
        item: leaf({ id: DATA_ID, title: "group" }),
        isLeaf: false,
        showCrs: false,
      },
    });
    // The virtual tree reuses this label for another row
    await wrapper.setProps({
      item: leaf({ id: OTHER_ID, geode_id: GEODE_ID, title: "points" }),
      isLeaf: true,
      showCrs: true,
    });

    expect(wrapper.get('[data-testid="tooltipCrsValue"]').text()).toContain("EPSG:2154");
  });
});

describe("item label crs mismatch", () => {
  test("warns about data in another crs than the project", async () => {
    const wrapper = await mountItemLabelRow("b");

    expect(wrapper.find('[data-testid="crsMismatchIcon"]').exists()).toBe(true);
    expect(wrapper.text()).toContain(
      "In EPSG:32631, project in EPSG:2154. Convert it to show it on the map.",
    );
  });

  test("a click on the warning asks for the crs edit of the data", async () => {
    const wrapper = await mountItemLabelRow("b");
    const crsStore = useCrsStore();
    await wrapper.find('[data-testid="crsMismatchIcon"]').trigger("click");

    // No app hosts the dialog yet: nothing is asked
    expect(crsStore.crsEditRequest).toBeUndefined();

    crsStore.enableCrsEdit();
    await wrapper.find('[data-testid="crsMismatchIcon"]').trigger("click");

    expect(crsStore.crsEditRequest).toBe("b");
  });

  test("warns about data without crs once the project has one", async () => {
    const wrapper = await mountItemLabelRow("local");

    expect(wrapper.find('[data-testid="crsMismatchIcon"]').exists()).toBe(true);
    expect(wrapper.text()).toContain(
      "No CRS, project in EPSG:2154. Georeference it to show it on the map.",
    );
  });

  test("no warning for data in the project crs, or outside data rows", async () => {
    const rows: [string, boolean][] = [
      ["a", true],
      ["b", false],
    ];
    // oxlint-disable no-await-in-loop
    for (const [id, showCrs] of rows) {
      const wrapper = await mountItemLabelRow(id, showCrs);

      expect(wrapper.find('[data-testid="crsMismatchIcon"]').exists()).toBe(false);
    }
    // oxlint-enable no-await-in-loop
  });
});

describe("item label local coordinates", () => {
  // Wires and wells cannot change CRS yet: nothing invites to georeference them
  test("no crs warning for a well without crs", async () => {
    const wrapper = await mountItemLabelRow("wellLocal");

    expect(wrapper.find('[data-testid="crsMismatchIcon"]').exists()).toBe(false);
  });

  test("warns about a well in another crs, without inviting to convert it", async () => {
    const wrapper = await mountItemLabelRow("well3D");
    const crsStore = useCrsStore();
    crsStore.enableCrsEdit();

    expect(wrapper.find('[data-testid="crsMismatchIcon"]').exists()).toBe(true);
    expect(wrapper.text()).toContain(
      "This data is in EPSG:32631, project in EPSG:2154. Wires and wells cannot be converted yet.",
    );

    await wrapper.find('[data-testid="crsMismatchIcon"]').trigger("click");

    expect(crsStore.crsEditRequest).toBeUndefined();
  });

  test("marks a well without 3D position", async () => {
    const wrapper = await mountItemLabelRow("wellLocal");

    expect(wrapper.find('[data-testid="localCoordinatesIcon"]').exists()).toBe(true);
    expect(wrapper.text()).toContain("Local coordinates (1D): this data has no 3D position");
  });

  test("no mark for a well in 3D, or for other data", async () => {
    // oxlint-disable no-await-in-loop
    for (const id of ["well3D", "local"]) {
      const wrapper = await mountItemLabelRow(id);

      expect(wrapper.find('[data-testid="localCoordinatesIcon"]').exists()).toBe(false);
    }
    // oxlint-enable no-await-in-loop
  });
});
