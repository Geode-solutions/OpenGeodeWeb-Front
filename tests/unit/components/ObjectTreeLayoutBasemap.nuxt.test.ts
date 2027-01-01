// Third party imports
import { type VueWrapper, flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import { mockAs, setupActivePinia, vuetify } from "@ogw_tests/utils";
import CommonTreeView from "@ogw_front/components/Viewer/ObjectTree/Base/CommonTreeView.vue";
import { LAMBERT } from "@ogw_tests/unit/helpers/crs";
import Layout from "@ogw_front/components/Viewer/ObjectTree/Layout.vue";
import { chosenArea } from "@ogw_tests/unit/helpers/chosen_area";
import { setBasemapOption } from "@ogw_tests/unit/helpers/basemap_option";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

vi.setConfig({ testTimeout: 10_000 });

const CONTAINER_WIDTH = 2000;

async function mountLayout(pinia: ReturnType<typeof setupActivePinia>): Promise<VueWrapper> {
  const wrapper = await mountSuspended(Layout, {
    global: { plugins: [vuetify, pinia] },
    props: { viewerId: "viewer_1", containerWidth: CONTAINER_WIDTH },
  });
  return wrapper;
}

function isShown(wrapper: VueWrapper): boolean {
  return wrapper.find(".treeview-layout").exists();
}

// No data in the project: only the basemap category can show the tree
describe("object tree layout without data", () => {
  let pinia = setupActivePinia();

  beforeEach(() => {
    vi.restoreAllMocks();
    pinia = setupActivePinia();
    setBasemapOption(true);
    setDataItems([]);
  });

  test("shows the tree once a place is chosen", async () => {
    const wrapper = await mountLayout(pinia);

    expect(isShown(wrapper)).toBe(false);

    useCrsStore().setChosenArea(chosenArea());
    await flushPromises();

    expect(isShown(wrapper)).toBe(true);

    wrapper.unmount();
  });

  test("stays hidden with the basemap option off", async () => {
    setBasemapOption(false);
    useCrsStore().setChosenArea(chosenArea());
    const wrapper = await mountLayout(pinia);

    expect(isShown(wrapper)).toBe(false);

    wrapper.unmount();
  });

  test("stays hidden with a project crs but no place", async () => {
    useCrsStore().setProjectCrs(LAMBERT);
    const wrapper = await mountLayout(pinia);

    expect(isShown(wrapper)).toBe(false);

    wrapper.unmount();
  });

  test("the maps are listed, shown by their eye and have their menu", async () => {
    const basemapStore = useBasemapStore();
    basemapStore.setMaps = mockAs<typeof basemapStore.setMaps>(
      vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
    );
    useCrsStore().setChosenArea(chosenArea());
    useTreeviewStore("viewer_1").setOpened("main", ["basemap"]);
    const wrapper = await mountLayout(pinia);
    const tree = wrapper.getComponent(CommonTreeView);

    expect(tree.props("items")).toMatchObject([
      {
        id: "online",
        children: [
          {
            id: "basemap",
            children: [
              { title: "Satellite" },
              { title: "Plan" },
              { title: "Geology" },
              { title: "Routes" },
            ],
          },
          { title: "Topography" },
        ],
      },
    ]);

    tree.vm.$emit("update:selected", [
      ...basemapStore.maps.map((map) => `basemap:${map}`),
      "basemap:geology",
    ]);
    tree.vm.$emit("contextmenu", { event: new MouseEvent("contextmenu"), item: { id: "basemap" } });

    expect(basemapStore.setMaps).toHaveBeenCalledExactlyOnceWith([...basemapStore.maps, "geology"]);
    expect(wrapper.emitted("show-menu")).toStrictEqual([
      [expect.objectContaining({ itemId: "basemap", context_type: "basemap" })],
    ]);

    wrapper.unmount();
  });
});
