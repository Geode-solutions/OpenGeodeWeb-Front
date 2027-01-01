// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

// Local imports
import {
  DATA_ID,
  VIEWER,
  answerViewer,
  createTopographyMocks,
  surfaceResponse,
} from "@ogw_tests/unit/helpers/topography_mocks";
import { WAIT, setupTopography, showTopography } from "@ogw_tests/unit/helpers/topography_store";
import { useDataStore } from "@ogw_front/stores/data";
import { useTopographyStore } from "@ogw_front/stores/topography";
import { useTreeviewStore } from "@ogw_front/stores/treeview";
import { useViewersStore } from "@ogw_front/stores/viewers";

vi.setConfig({ testTimeout: 10_000 });

const OTHER_SIDE = 1024;

// The data of the project, once as many as expected are listed
async function projectData(count: number): Promise<string[]> {
  const dataStore = useDataStore();
  await vi.waitFor(() => {
    expect(dataStore.items).toHaveLength(count);
  }, WAIT);
  return dataStore.items.map((item) => item.data_id);
}

describe("topography added to the project", () => {
  let mocks = createTopographyMocks();

  beforeEach(async () => {
    mocks = createTopographyMocks();
    await setupTopography(mocks);
  });

  test("the surface shown becomes a data marked new, and the layer goes", async () => {
    const topographyStore = await showTopography();
    await topographyStore.addToProject();

    expect(mocks.addRequest).toHaveBeenCalledExactlyOnceWith({ id: "surface-1" });
    await expect(projectData(2)).resolves.toStrictEqual(
      expect.arrayContaining([DATA_ID, "surface-1"]),
    );
    expect(useTreeviewStore(VIEWER).selection).toContain("surface-1");
    expect(useViewersStore().newDataIds.has("surface-1")).toBe(true);
    expect(topographyStore).toMatchObject({ shown: false, layerId: undefined, adding: false });
  });

  test("two clicks add it once, and nothing is deleted nor downloaded", async () => {
    const topographyStore = await showTopography();
    await Promise.all([topographyStore.addToProject(), topographyStore.addToProject()]);
    await topographyStore.addToProject();

    expect(mocks.addRequest).toHaveBeenCalledExactlyOnceWith(expect.anything());
    expect(mocks.deleteRequest).not.toHaveBeenCalled();
    expect(mocks.topographyRequest).toHaveBeenCalledExactlyOnceWith(expect.anything());
  });

  test("turned on and added again, it is a new surface", async () => {
    const topographyStore = await showTopography();
    await topographyStore.addToProject();
    await projectData(2);
    await topographyStore.setShown(true);
    await topographyStore.addToProject();
    const added = await projectData([DATA_ID, "surface-1", "surface-2"].length);

    expect(added).toStrictEqual(expect.arrayContaining(["surface-1", "surface-2"]));
    // Numbered as the objects the user creates
    expect(useDataStore().items.map(({ name }) => name)).toStrictEqual(
      expect.arrayContaining(["Topography (IGN RGE ALTI)", "Topography (IGN RGE ALTI) 2"]),
    );
  });

  test("a failure leaves the layer as it was", async () => {
    mocks.addRequest.mockRejectedValueOnce(new Error("500"));
    const topographyStore = await showTopography();
    await topographyStore.addToProject();

    expect(topographyStore).toMatchObject({ shown: true, layerId: "surface-1", adding: false });
    expect(mocks.deleteRequest).not.toHaveBeenCalled();
    await expect(projectData(1)).resolves.toStrictEqual([DATA_ID]);
  });

  test("a surface replaced while it is added is added, never deleted", async () => {
    const added = Promise.withResolvers<unknown>();
    mocks.addRequest.mockReturnValueOnce(added.promise);
    const topographyStore = await showTopography();
    const adding = topographyStore.addToProject();
    await topographyStore.setMaxSide(OTHER_SIDE);

    expect(topographyStore.layerId).toBe("surface-2");

    added.resolve({});
    await adding;

    expect(mocks.deleteRequest).not.toHaveBeenCalled();
    expect(topographyStore).toMatchObject({ shown: true, layerId: "surface-2" });
    await expect(projectData(2)).resolves.toContain("surface-1");
  });

  test("a project left meanwhile does not receive the surface", async () => {
    const added = Promise.withResolvers<unknown>();
    mocks.addRequest.mockReturnValueOnce(added.promise);
    const topographyStore = await showTopography();
    const adding = topographyStore.addToProject();
    topographyStore.reset();
    added.resolve({});
    await adding;
    await flushPromises();

    await expect(projectData(1)).resolves.toStrictEqual([DATA_ID]);
  });

  test("a project left while the surface leaves the viewer does not receive it", async () => {
    const left = Promise.withResolvers<unknown>();
    const topographyStore = await showTopography();
    answerViewer(mocks, "deregister", async () => {
      await left.promise;
    });
    const adding = topographyStore.addToProject();
    await vi.waitFor(() => {
      expect(mocks.viewerRequest).toHaveBeenCalledWith("deregister", { id: "surface-1" });
    }, WAIT);
    topographyStore.reset();
    left.resolve({});
    await adding;
    await flushPromises();

    await expect(projectData(1)).resolves.toStrictEqual([DATA_ID]);
  });

  test("added then shown while the former surface is deleted, it is downloaded", async () => {
    const deleted = Promise.withResolvers<unknown>();
    mocks.topographyRequest.mockResolvedValueOnce(surfaceResponse("surface-3"));
    const topographyStore = await showTopography();
    mocks.deleteRequest.mockReturnValueOnce(deleted.promise);
    const replacing = topographyStore.setMaxSide(OTHER_SIDE);
    await vi.waitFor(() => {
      expect(mocks.deleteRequest).toHaveBeenCalledWith({ id: "surface-1" });
    }, WAIT);
    await topographyStore.addToProject();
    const again = topographyStore.setShown(true);
    await flushPromises();
    deleted.resolve({});
    await Promise.all([replacing, again]);

    expect(topographyStore).toMatchObject({ shown: true, layerId: "surface-3" });
  });

  test("nothing is added while nothing is shown", async () => {
    await useTopographyStore().addToProject();

    expect(mocks.addRequest).not.toHaveBeenCalled();
  });
});
