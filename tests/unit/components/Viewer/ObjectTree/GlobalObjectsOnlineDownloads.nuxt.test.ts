// Third party imports
import { type VueWrapper, flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { NEAR, closeViewers, look, showViewer } from "@ogw_tests/unit/helpers/topography_view";
import { VIEWER, createTopographyMocks } from "@ogw_tests/unit/helpers/topography_mocks";
import { WAIT, setupTopography } from "@ogw_tests/unit/helpers/topography_store";
import {
  clickEye,
  eye,
  foldOnline,
  isDownloading,
  mountOnlineTree,
} from "@ogw_tests/unit/helpers/online_tree";
import { useBasemapStore } from "@ogw_front/stores/basemap";

vi.setConfig({ testTimeout: 10_000 });

const OTHER_VIEWER = "viewer_2";
const AROUND = { x_min: -5000, y_min: -5000, x_max: 5000, y_max: 5000 };
const BASE = {
  id: "basemap-1",
  columns: 1,
  rows: 1,
  zoom: 10,
  bounds: AROUND,
  maps: [{ map: "satellite" }],
  failed_maps: [],
};

async function waitDownload(tree: VueWrapper, title: string, expected: boolean): Promise<void> {
  await vi.waitFor(() => {
    expect(isDownloading(tree, title)).toBe(expected);
  }, WAIT);
}

describe("spinner of the maps", () => {
  let mocks = createTopographyMocks();
  let build = Promise.withResolvers<Record<string, unknown>>();

  beforeEach(() => {
    mocks = createTopographyMocks();
    build = Promise.withResolvers();
  });

  afterEach(closeViewers);

  // The tree while the maps are built
  async function mountBuilding(): Promise<VueWrapper> {
    const pinia = await setupTopography(mocks);
    mocks.buildRequest.mockReturnValue(build.promise);
    const tree = await mountOnlineTree(pinia);
    void useBasemapStore().rebuild();
    await flushPromises();
    return tree;
  }

  test("comes after a while on the shown maps, beside their eye, and goes with the answer", async () => {
    const tree = await mountBuilding();

    expect(isDownloading(tree, "Satellite")).toBe(false);

    await waitDownload(tree, "Satellite", true);

    expect(eye(tree, "Satellite")).toBe("visible");
    expect(isDownloading(tree, "Plan")).toBe(false);
    expect(isDownloading(tree, "Basemap")).toBe(false);

    build.resolve(BASE);
    await waitDownload(tree, "Satellite", false);

    tree.unmount();
  });

  test("is on the group while it is folded", async () => {
    const tree = await mountBuilding();
    await foldOnline(tree, ["basemap"]);
    await waitDownload(tree, "Basemap", true);

    expect(isDownloading(tree, "Online data")).toBe(false);

    await foldOnline(tree, ["online"]);
    await waitDownload(tree, "Online data", true);

    tree.unmount();
  });

  test("goes after a failure", async () => {
    const tree = await mountBuilding();
    await waitDownload(tree, "Satellite", true);
    build.reject(new Error("502"));
    await flushPromises();

    expect(isDownloading(tree, "Satellite")).toBe(false);

    tree.unmount();
  });

  test("goes when the map is hidden meanwhile", async () => {
    const tree = await mountBuilding();
    await waitDownload(tree, "Satellite", true);
    await clickEye(tree, "Satellite");

    expect(isDownloading(tree, "Satellite")).toBe(false);

    tree.unmount();
  });

  test("the sharper map of a viewer shows it in the tree of this viewer only", async () => {
    const pinia = await setupTopography(mocks);
    mocks.buildRequest.mockResolvedValueOnce(BASE).mockReturnValueOnce(build.promise);
    await useBasemapStore().rebuild();
    showViewer(VIEWER);
    const tree = await mountOnlineTree(pinia);
    const other = await mountOnlineTree(pinia, OTHER_VIEWER);
    look({ distance: NEAR });
    await waitDownload(tree, "Satellite", true);

    expect(isDownloading(other, "Satellite")).toBe(false);

    build.resolve({ ...BASE, id: "detail-1", zoom: 18 });
    await waitDownload(tree, "Satellite", false);

    tree.unmount();
    other.unmount();
  });
});
