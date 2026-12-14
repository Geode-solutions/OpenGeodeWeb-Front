// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

// Local imports
import { mountTree, treeItems, treeSelection } from "@ogw_tests/unit/helpers/global_objects";
import { setBasemapOption } from "@ogw_tests/unit/helpers/basemap_option";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

vi.setConfig({ testTimeout: 10_000 });

describe("global objects basemap category", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setBasemapOption(true);
  });

  test("comes first once data is in the project crs", async () => {
    const wrapper = await mountTree(true);

    expect(treeItems(wrapper)[0]?.id).toBe("basemap");
    expect(treeSelection(wrapper)).toStrictEqual(["basemap:satellite"]);
    // The data selection, saved with the project, never holds the basemap rows
    expect(useTreeviewStore("viewer_1").selection).toStrictEqual([]);
  });

  test("is absent without data in a crs", async () => {
    const wrapper = await mountTree(false);

    expect(treeItems(wrapper).map(({ id }) => id)).not.toContain("basemap");
  });

  test("a map eye adds that map, never as a data visibility", async () => {
    const wrapper = await mountTree(true);
    const treeviewStore = useTreeviewStore("viewer_1");
    await wrapper.get('[data-testid="routesEye"]').trigger("click");
    await flushPromises();

    expect(useBasemapStore().setMaps).toHaveBeenCalledWith(["satellite", "routes"]);
    expect(treeSelection(wrapper)).toStrictEqual(["basemap:satellite", "basemap:routes"]);
    expect(treeviewStore.selection).toStrictEqual([]);
    expect(useDataStyleStore("viewer_1").setVisibility).not.toHaveBeenCalled();
  });

  test("right click on a map opens the basemap menu", async () => {
    const wrapper = await mountTree(true);
    await wrapper.get('[data-testid="planRow"]').trigger("click");

    expect(wrapper.emitted("show-menu")).toStrictEqual([
      [expect.objectContaining({ itemId: "basemap:plan", context_type: "basemap" })],
    ]);
  });
});
