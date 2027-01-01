// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

// Local imports
import { WAIT, setupTopography, showTopography } from "@ogw_tests/unit/helpers/topography_store";
import {
  eye,
  isOffered,
  mountOnlineTree,
  row,
  rowTitles,
} from "@ogw_tests/unit/helpers/online_tree";
import { createTopographyMocks } from "@ogw_tests/unit/helpers/topography_mocks";

vi.setConfig({ testTimeout: 10_000 });

const ONLINE = ["Online data", "Basemap", "Satellite", "Plan", "Geology", "Routes", "Topography"];
const DATA = ["PointSet3D", "points"];
const ADD_BUTTON = "addTopographyToProjectButton";

describe("online data in the objects tree", () => {
  let mocks = createTopographyMocks();

  beforeEach(() => {
    mocks = createTopographyMocks();
  });

  test("with the option off, the tree only has the data", async () => {
    const pinia = await setupTopography(mocks, { option: false });
    const wrapper = await mountOnlineTree(pinia);

    expect(rowTitles(wrapper)).toStrictEqual(DATA);

    wrapper.unmount();
  });

  test("comes first, with the maps and the topography", async () => {
    const wrapper = await mountOnlineTree(await setupTopography(mocks));

    expect(rowTitles(wrapper)).toStrictEqual([...ONLINE, ...DATA]);

    wrapper.unmount();
  });

  test("without georeferenced data, the group is absent", async () => {
    const wrapper = await mountOnlineTree(await setupTopography(mocks, { crs: undefined }));

    expect(rowTitles(wrapper)).toStrictEqual(DATA);

    wrapper.unmount();
  });
});

describe("row of the topography", () => {
  let mocks = createTopographyMocks();

  beforeEach(() => {
    mocks = createTopographyMocks();
  });

  test("has its own menu, and the group has none", async () => {
    const wrapper = await mountOnlineTree(await setupTopography(mocks));
    await row(wrapper, "Topography").trigger("contextmenu");
    await row(wrapper, "Online data").trigger("contextmenu");

    expect(wrapper.emitted("show-menu")).toStrictEqual([
      [expect.objectContaining({ itemId: "online:topography", context_type: "topography" })],
    ]);

    wrapper.unmount();
  });

  test("adds the surface to the project, only while it is shown", async () => {
    const wrapper = await mountOnlineTree(await setupTopography(mocks));

    expect(isOffered(wrapper, ADD_BUTTON)).toBe(false);

    await showTopography();
    await flushPromises();
    await row(wrapper, "Topography").get(`[data-testid="${ADD_BUTTON}"]`).trigger("click");
    await vi.waitFor(() => {
      expect(rowTitles(wrapper)).toStrictEqual([
        ...ONLINE,
        ...DATA,
        "TriangulatedSurface3D",
        "Topography (IGN RGE ALTI)",
      ]);
    }, WAIT);

    expect(eye(wrapper, "Topography")).toBe("hidden");
    expect(isOffered(wrapper, ADD_BUTTON)).toBe(false);

    wrapper.unmount();
  });
});
