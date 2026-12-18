// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import { mountItemLabelRow } from "@ogw_tests/unit/helpers/item_label";
import { useCrsStore } from "@ogw_front/stores/crs";

vi.setConfig({ testTimeout: 10_000 });

describe("item label local coordinates", () => {
  test("no crs warning for a well without 3D position", async () => {
    const wrapper = await mountItemLabelRow("wellLocal");

    expect(wrapper.find('[data-testid="crsMismatchIcon"]').exists()).toBe(false);
  });

  test("warns about a well in another crs and opens its crs dialog", async () => {
    const wrapper = await mountItemLabelRow("well3D");
    const crsStore = useCrsStore();
    crsStore.enableCrsEdit();

    expect(wrapper.find('[data-testid="crsMismatchIcon"]').exists()).toBe(true);
    expect(wrapper.text()).toContain(
      "In EPSG:32631, project in EPSG:2154. Convert it to show it on the map.",
    );

    await wrapper.find('[data-testid="crsMismatchIcon"]').trigger("click");

    expect(crsStore.crsEditRequest).toBe("well3D");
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
