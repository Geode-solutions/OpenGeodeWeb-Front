// Third party imports
import { type VueWrapper, flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { promiseTimeout } from "@vueuse/core";

// Local imports
import {
  DATA_ID,
  VIEWER,
  createTopographyMocks,
  drawnOver,
} from "@ogw_tests/unit/helpers/topography_mocks";
import { clickEye, mountOnlineTree } from "@ogw_tests/unit/helpers/online_tree";
import { setupTopography, showTopography } from "@ogw_tests/unit/helpers/topography_store";
import { mockAs } from "@ogw_tests/utils";
import { resetProject } from "@ogw_front/composables/project_manager_helpers/reset";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useHybridDb } from "@ogw_internal/stores/hybrid_viewer/hybrid_db";
import { useOnlineGroupStore } from "@ogw_front/stores/online_group";
import { useTopographyStore } from "@ogw_front/stores/topography";
import { useTreeviewStore } from "@ogw_front/stores/treeview";
import { useViewerStore } from "@ogw_front/stores/viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";

vi.setConfig({ testTimeout: 10_000 });

vi.mock(import("@ogw_front/composables/project_manager_helpers/viewer_session"), () => ({
  importProjectToViewer: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  releaseViewerDatabase: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
}));

// Longer than the delay after which the maps follow the data
const AFTER_REBUILD = 900;
const FARTHER = { x_min: 0, y_min: 0, x_max: 5000, y_max: 5000 };

describe("eye of the online data", () => {
  let mocks = createTopographyMocks();

  beforeEach(() => {
    mocks = createTopographyMocks();
  });

  // The tree of a project whose maps are built, with no build waiting
  async function mountBuiltTree(): Promise<VueWrapper> {
    const pinia = await setupTopography(mocks);
    await useBasemapStore().rebuild();
    const wrapper = await mountOnlineTree(pinia);
    await promiseTimeout(AFTER_REBUILD);
    await flushPromises();
    mocks.buildRequest.mockClear();
    return wrapper;
  }

  test("the maps are still shown and hidden by their eyes", async () => {
    const wrapper = await mountBuiltTree();
    await clickEye(wrapper, "Routes");

    expect(useBasemapStore().maps).toStrictEqual(["satellite", "routes"]);

    await clickEye(wrapper, "Basemap");

    expect(useBasemapStore().maps).toStrictEqual([]);

    await clickEye(wrapper, "Basemap");

    expect(useBasemapStore().maps).toStrictEqual(["satellite", "routes"]);
    expect(mocks.topographyRequest).not.toHaveBeenCalled();

    wrapper.unmount();
  });

  test("never downloads", async () => {
    const wrapper = await mountBuiltTree();
    await clickEye(wrapper, "Online data");

    expect(useBasemapStore().maps).toStrictEqual([]);

    await clickEye(wrapper, "Online data");

    expect(useBasemapStore().maps).toStrictEqual(["satellite"]);
    expect(mocks.providersRequest).not.toHaveBeenCalled();

    wrapper.unmount();
  });

  test("hides what is on, then shows it again", async () => {
    const wrapper = await mountBuiltTree();
    await showTopography();
    await flushPromises();
    await clickEye(wrapper, "Online data");

    expect(useBasemapStore().maps).toStrictEqual([]);
    expect(useTopographyStore().shown).toBe(false);
    expect(useTreeviewStore(VIEWER).selection).toContain("points");

    await clickEye(wrapper, "Online data");

    expect(useBasemapStore().maps).toStrictEqual(["satellite"]);
    expect(useTopographyStore().shown).toBe(true);

    wrapper.unmount();
  });

  test("what was hidden on its own stays hidden", async () => {
    const wrapper = await mountBuiltTree();
    await showTopography();
    await flushPromises();
    await clickEye(wrapper, "Topography");
    await clickEye(wrapper, "Online data");
    await clickEye(wrapper, "Online data");

    expect(useBasemapStore().maps).toStrictEqual(["satellite"]);
    expect(useTopographyStore().shown).toBe(false);

    wrapper.unmount();
  });

  test("leaves off the maps of a project saved without them, and builds none", async () => {
    const pinia = await setupTopography(mocks);
    await useBasemapStore().importStores({ maps: [] });
    await promiseTimeout(AFTER_REBUILD);
    mocks.buildRequest.mockClear();
    const wrapper = await mountOnlineTree(pinia);
    await clickEye(wrapper, "Online data");
    await flushPromises();

    expect(useBasemapStore().maps).toStrictEqual([]);
    expect(mocks.buildRequest).not.toHaveBeenCalled();

    wrapper.unmount();
  });

  test("builds no map when the data changed while it hid them", async () => {
    const wrapper = await mountBuiltTree();
    await clickEye(wrapper, "Online data");
    useHybridDb(VIEWER)[DATA_ID] = drawnOver(FARTHER);
    await promiseTimeout(AFTER_REBUILD);
    await clickEye(wrapper, "Online data");
    await flushPromises();

    expect(useBasemapStore().maps).toStrictEqual([]);
    expect(mocks.buildRequest).not.toHaveBeenCalled();

    wrapper.unmount();
  });

  test("leaves off the maps hidden one by one", async () => {
    const wrapper = await mountBuiltTree();
    await clickEye(wrapper, "Satellite");
    await clickEye(wrapper, "Online data");

    expect(useBasemapStore().maps).toStrictEqual([]);

    wrapper.unmount();
  });

  test("another tree shows again what this one hid", async () => {
    const pinia = await setupTopography(mocks);
    await useBasemapStore().rebuild();
    const wrapper = await mountOnlineTree(pinia);
    await showTopography();
    await flushPromises();
    await clickEye(wrapper, "Topography");
    await clickEye(wrapper, "Online data");
    wrapper.unmount();
    const other = await mountOnlineTree(pinia);
    await clickEye(other, "Online data");

    expect(useBasemapStore().maps).toStrictEqual(["satellite"]);
    expect(useTopographyStore().shown).toBe(false);

    other.unmount();
  });

  test("a new project starts without what was hidden in the former one", async () => {
    const wrapper = await mountBuiltTree();
    await clickEye(wrapper, "Online data");

    expect(useOnlineGroupStore().hidden.maps).toStrictEqual(["satellite"]);

    useViewersStore().resetViewers = mockAs<ReturnType<typeof useViewersStore>["resetViewers"]>(
      vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
    );
    useViewerStore().ws_connect = mockAs<ReturnType<typeof useViewerStore>["ws_connect"]>(
      vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
    );
    await resetProject();

    expect(useOnlineGroupStore().hidden).toStrictEqual({ maps: [], topography: false });

    wrapper.unmount();
  });
});
