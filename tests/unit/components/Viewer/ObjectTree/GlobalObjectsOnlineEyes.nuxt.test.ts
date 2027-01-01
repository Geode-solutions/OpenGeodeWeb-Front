// Third party imports
import { type VueWrapper, flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  VIEWER,
  createTopographyMocks,
  surfaceResponse,
} from "@ogw_tests/unit/helpers/topography_mocks";
import {
  WAIT,
  pendingDownload,
  setupTopography,
  showTopography,
} from "@ogw_tests/unit/helpers/topography_store";
import {
  clickEye,
  eye,
  isOffered,
  mountOnlineTree,
  rowTitles,
  searchTree,
} from "@ogw_tests/unit/helpers/online_tree";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useTopographyStore } from "@ogw_front/stores/topography";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

vi.setConfig({ testTimeout: 10_000 });

const SPINNER = "downloadingRowSpinner";

describe("eye of the topography", () => {
  let mocks = createTopographyMocks();
  let wrapper: VueWrapper | undefined = undefined;

  async function mountTree(): Promise<VueWrapper> {
    wrapper = await mountOnlineTree(await setupTopography(mocks));
    return wrapper;
  }

  beforeEach(() => {
    wrapper?.unmount();
    mocks = createTopographyMocks();
  });

  test("the first click downloads the surface, then it only shows and hides it", async () => {
    const tree = await mountTree();
    await clickEye(tree, "Topography");
    await flushPromises();

    expect(eye(tree, "Topography")).toBe("visible");
    expect(rowTitles(tree)).not.toContain("TriangulatedSurface3D");

    await clickEye(tree, "Topography");

    expect(eye(tree, "Topography")).toBe("hidden");

    await clickEye(tree, "Topography");

    expect(eye(tree, "Topography")).toBe("visible");
    expect(mocks.topographyRequest).toHaveBeenCalledExactlyOnceWith(expect.anything());
  });

  test("a failure turns the eye off again, and it can be tried again", async () => {
    const tree = await mountTree();
    mocks.topographyRequest.mockReset();
    mocks.topographyRequest.mockRejectedValueOnce(new Error("502"));
    mocks.topographyRequest.mockResolvedValueOnce(surfaceResponse("surface-1"));
    await clickEye(tree, "Topography");

    expect(eye(tree, "Topography")).toBe("hidden");

    await clickEye(tree, "Topography");

    expect(eye(tree, "Topography")).toBe("visible");
  });

  test("the search finds it, and hiding its row does not hide the topography", async () => {
    const tree = await mountTree();
    await showTopography();
    await searchTree(tree, "nothing");
    await searchTree(tree, "topo");

    expect(rowTitles(tree)).toStrictEqual(["Online data", "Topography"]);
    expect(eye(tree, "Topography")).toBe("visible");
  });
});

describe("spinner of the topography", () => {
  let mocks = createTopographyMocks();

  beforeEach(() => {
    mocks = createTopographyMocks();
  });

  // The tree during the first download, which the test answers itself
  async function mountDownloading(): Promise<{
    tree: VueWrapper;
    download: ReturnType<typeof pendingDownload>;
  }> {
    const tree = await mountOnlineTree(await setupTopography(mocks));
    const download = pendingDownload(mocks);
    await clickEye(tree, "Topography");
    await flushPromises();
    return { tree, download };
  }

  async function waitSpinner(tree: VueWrapper): Promise<void> {
    await vi.waitFor(() => {
      expect(isOffered(tree, SPINNER)).toBe(true);
    }, WAIT);
  }

  test("comes after a while, beside an eye that stays, and goes with the answer", async () => {
    const { tree, download } = await mountDownloading();

    expect(isOffered(tree, SPINNER)).toBe(false);

    await waitSpinner(tree);

    expect(eye(tree, "Topography")).toBe("visible");

    download.resolve(surfaceResponse("surface-1"));
    await flushPromises();

    expect(isOffered(tree, SPINNER)).toBe(false);

    tree.unmount();
  });

  test("goes after a failure", async () => {
    const { tree, download } = await mountDownloading();
    await waitSpinner(tree);
    download.reject(new Error("502"));
    await flushPromises();

    expect(isOffered(tree, SPINNER)).toBe(false);

    tree.unmount();
  });

  test("goes when the eye is turned off meanwhile", async () => {
    const { tree, download } = await mountDownloading();
    await waitSpinner(tree);
    await clickEye(tree, "Topography");

    expect(isOffered(tree, SPINNER)).toBe(false);
    expect(eye(tree, "Topography")).toBe("hidden");

    download.resolve(surfaceResponse("surface-1"));
    await flushPromises();

    expect(eye(tree, "Topography")).toBe("hidden");
    expect(mocks.deleteRequest).toHaveBeenCalledExactlyOnceWith({ id: "surface-1" });

    tree.unmount();
  });
});

describe("eye of the online data", () => {
  let mocks = createTopographyMocks();

  beforeEach(() => {
    mocks = createTopographyMocks();
  });

  test("the maps are still shown and hidden by their eyes", async () => {
    const wrapper = await mountOnlineTree(await setupTopography(mocks));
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
    const wrapper = await mountOnlineTree(await setupTopography(mocks));
    await clickEye(wrapper, "Online data");

    expect(useBasemapStore().maps).toStrictEqual([]);

    await clickEye(wrapper, "Online data");

    expect(useBasemapStore().maps).toStrictEqual(["satellite"]);
    expect(mocks.providersRequest).not.toHaveBeenCalled();

    wrapper.unmount();
  });

  test("hides what is on, then shows it again", async () => {
    const wrapper = await mountOnlineTree(await setupTopography(mocks));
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
    const wrapper = await mountOnlineTree(await setupTopography(mocks));
    await showTopography();
    await flushPromises();
    await clickEye(wrapper, "Topography");
    await clickEye(wrapper, "Online data");
    await clickEye(wrapper, "Online data");

    expect(useBasemapStore().maps).toStrictEqual(["satellite"]);
    expect(useTopographyStore().shown).toBe(false);

    wrapper.unmount();
  });
});
