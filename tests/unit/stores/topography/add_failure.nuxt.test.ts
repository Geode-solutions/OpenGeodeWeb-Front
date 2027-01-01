// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { consola } from "consola";
import { flushPromises } from "@vue/test-utils";

// Local imports
import {
  DATA_ID,
  VIEWER,
  createTopographyMocks,
  refuseViewers,
} from "@ogw_tests/unit/helpers/topography_mocks";
import { setupTopography, showTopography } from "@ogw_tests/unit/helpers/topography_store";
import { useDataStore } from "@ogw_front/stores/data";
import { useTreeviewStore } from "@ogw_front/stores/treeview";
import { useViewersStore } from "@ogw_front/stores/viewers";

vi.setConfig({ testTimeout: 10_000 });

const OTHER_SIDE = 1024;
const ADDED = { id: "surface-1", added: true };

// In the tree of the viewer, or drawn by it
function shownData(): string[] {
  const rows = useTreeviewStore(VIEWER).items.flatMap(({ children }) => children);
  return [...rows.map(({ id }) => id), ...(useViewersStore().contents[VIEWER] ?? [])];
}

async function storedData(): Promise<string[]> {
  const items = await useDataStore().allItems();
  return items.map(({ data_id }) => data_id);
}

describe("topography that cannot be shown once added to the project", () => {
  let mocks = createTopographyMocks();

  beforeEach(async () => {
    mocks = createTopographyMocks();
    await setupTopography(mocks);
  });

  // The viewer refuses the surface once the back has added it
  function refuseAdded(request: string): void {
    mocks.addRequest.mockImplementationOnce(async () => {
      await Promise.resolve();
      refuseViewers(mocks, request, () => mocks.topographyRequest.mock.calls.length === 1);
      return {};
    });
  }

  test.each(["register", "add_to_viewer"])(
    "refused by %s, nothing of it stays and the ground is shown again",
    async (request) => {
      const topographyStore = await showTopography();
      refuseAdded(request);
      await topographyStore.addToProject();
      await flushPromises();

      expect(mocks.deleteRequest).toHaveBeenCalledExactlyOnceWith(ADDED);
      await expect(storedData()).resolves.toStrictEqual([DATA_ID]);
      expect(shownData()).not.toContain("surface-1");
      expect(topographyStore).toMatchObject({ shown: true, layerId: "surface-2", adding: false });
    },
  );

  test("undone only in part, it is logged once and the ground is shown again", async () => {
    const warn = vi.spyOn(consola, "warn").mockReturnValue(undefined);
    const topographyStore = await showTopography();
    refuseAdded("register");
    const error = new Error("500");
    mocks.deleteRequest.mockRejectedValue(error);
    await topographyStore.addToProject();
    await flushPromises();

    expect(mocks.deleteRequest).toHaveBeenCalledExactlyOnceWith(ADDED);
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("surface-1"), error);
    await expect(storedData()).resolves.toStrictEqual([DATA_ID]);
    expect(topographyStore).toMatchObject({ shown: true, layerId: "surface-2", adding: false });
  });

  test("replaced while it was added, the ground shown stays", async () => {
    const added = Promise.withResolvers<unknown>();
    mocks.addRequest.mockReturnValueOnce(added.promise);
    const topographyStore = await showTopography();
    const adding = topographyStore.addToProject();
    await topographyStore.setMaxSide(OTHER_SIDE);
    refuseViewers(mocks, "register", () => true);
    added.resolve({});
    await adding;
    await flushPromises();

    expect(mocks.deleteRequest).toHaveBeenCalledExactlyOnceWith(ADDED);
    expect(topographyStore).toMatchObject({ shown: true, layerId: "surface-2" });
    expect(mocks.topographyRequest).toHaveBeenCalledTimes(2);
  });

  test("the viewer refuses everything: the ground is asked again once", async () => {
    const topographyStore = await showTopography();
    refuseViewers(mocks, "register", () => true);
    await topographyStore.addToProject();
    await flushPromises();

    expect(mocks.topographyRequest).toHaveBeenCalledTimes(2);
    expect(topographyStore).toMatchObject({ shown: false, layerId: undefined, adding: false });
  });

  test("the project left meanwhile is the one the servers cleared", async () => {
    const refused = Promise.withResolvers<unknown>();
    const topographyStore = await showTopography();
    refuseViewers(mocks, "register", () => true, refused.promise);
    const adding = topographyStore.addToProject();
    await vi.waitFor(() => {
      expect(mocks.viewerRequest).toHaveBeenLastCalledWith(
        "register",
        expect.objectContaining({ id: "surface-1" }),
      );
    });
    topographyStore.reset();
    refused.resolve({});
    await adding;
    await flushPromises();

    expect(mocks.deleteRequest).not.toHaveBeenCalled();
    expect(topographyStore).toMatchObject({ shown: false, adding: false });
  });
});
