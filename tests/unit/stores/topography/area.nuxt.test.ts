// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";
import { promiseTimeout } from "@vueuse/core";

// Local imports
import {
  DATA_BOUNDS,
  DATA_ID,
  SURFACE_BOUNDS,
  createTopographyMocks,
} from "@ogw_tests/unit/helpers/topography_mocks";
import { WAIT, setupTopography, showTopography } from "@ogw_tests/unit/helpers/topography_store";
import { reopen, savedStores } from "@ogw_tests/unit/helpers/topography_project";
import { AREA } from "@ogw_tests/unit/helpers/chosen_area";
import { LAMBERT } from "@ogw_tests/unit/helpers/crs";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDataStore } from "@ogw_front/stores/data";
import { useTopographyStore } from "@ogw_front/stores/topography";

vi.setConfig({ testTimeout: 15_000 });

vi.mock(import("@ogw_front/composables/project_manager_helpers/viewer_session"), () => ({
  importProjectToViewer: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  releaseViewerDatabase: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
}));

// Longer than the delay after which the maps and the topography follow the data
const AFTER_REBUILD = 900;

const CHOSEN = { area: AREA, bounds: DATA_BOUNDS, crs: LAMBERT, automatic: false };

async function settle(): Promise<void> {
  await flushPromises();
  await promiseTimeout(AFTER_REBUILD);
  await flushPromises();
}

async function waitData(ids: string[]): Promise<void> {
  const dataStore = useDataStore();
  await vi.waitFor(() => {
    expect(dataStore.items.map((item) => item.data_id).toSorted()).toStrictEqual(ids.toSorted());
  }, WAIT);
  await settle();
}

async function showAndAdd(): Promise<void> {
  const topographyStore = await showTopography();
  await topographyStore.addToProject();
}

describe("area of a project with added topographies", () => {
  let mocks = createTopographyMocks();

  beforeEach(async () => {
    mocks = createTopographyMocks();
    await setupTopography(mocks);
    await useBasemapStore().rebuild();
    await settle();
    mocks.buildRequest.mockClear();
  });

  test("two + keep the same area, and build no map", async () => {
    await showAndAdd();
    await waitData([DATA_ID, "surface-1"]);

    await showAndAdd();
    await waitData([DATA_ID, "surface-1", "surface-2"]);

    expect(mocks.topographyRequest.mock.calls.map(([params]) => params.bounds)).toStrictEqual([
      DATA_BOUNDS,
      DATA_BOUNDS,
    ]);
    expect(mocks.buildRequest).not.toHaveBeenCalled();
  });

  test("the maps are still draped on the added surface", async () => {
    await showAndAdd();
    await waitData([DATA_ID, "surface-1"]);

    expect(useCrsStore().georeferencedIds).toContain("surface-1");

    const drapes = mocks.viewerRequest.mock.calls.filter(([name]) => name === "basemap_drape");

    expect(drapes.at(-1)).toStrictEqual([
      "basemap_drape",
      { id: "basemap-1", data_ids: useCrsStore().georeferencedIds },
    ]);
  });

  test("opened again, the area is still the one of the other data", async () => {
    await showAndAdd();
    await waitData([DATA_ID, "surface-1"]);
    const reopened = await reopen(await savedStores());
    await waitData([DATA_ID, "surface-1"]);
    await showTopography();

    const builds = reopened.buildRequest.mock.calls.map(([params]) => params.bounds);

    expect(builds.length).toBeGreaterThan(0);
    expect(new Set(builds.map((bounds) => JSON.stringify(bounds)))).toStrictEqual(
      new Set([JSON.stringify(DATA_BOUNDS)]),
    );
    expect(reopened.topographyRequest).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ bounds: DATA_BOUNDS }),
    );
  });

  test("opened again slowly, no map is built for the widened area", async () => {
    await showAndAdd();
    await waitData([DATA_ID, "surface-1"]);
    const reopened = await reopen(await savedStores(), { restoring: AFTER_REBUILD });
    await waitData([DATA_ID, "surface-1"]);

    expect(reopened.buildRequest).toHaveBeenCalledWith(
      expect.objectContaining({ bounds: DATA_BOUNDS }),
    );
    expect(reopened.buildRequest).not.toHaveBeenCalledWith(
      expect.objectContaining({ bounds: SURFACE_BOUNDS }),
    );
  });

  test("a deleted surface is forgotten by the next save", async () => {
    await showAndAdd();
    await waitData([DATA_ID, "surface-1"]);

    await expect(savedStores()).resolves.toHaveProperty("topography.state.added_ids", [
      "surface-1",
    ]);

    await useDataStore().deleteItem("surface-1");
    await waitData([DATA_ID]);

    await expect(savedStores()).resolves.not.toHaveProperty("topography");
    expect(mocks.buildRequest).not.toHaveBeenCalled();
  });

  test("once the other data are deleted, the added surface gives the area", async () => {
    await showAndAdd();
    await waitData([DATA_ID, "surface-1"]);
    await useDataStore().deleteItem(DATA_ID);
    await waitData(["surface-1"]);

    expect(mocks.buildRequest).toHaveBeenLastCalledWith(
      expect.objectContaining({ bounds: SURFACE_BOUNDS }),
    );

    await showTopography();

    expect(mocks.topographyRequest).toHaveBeenLastCalledWith(
      expect.objectContaining({ bounds: SURFACE_BOUNDS }),
    );
  });

  test("a project saved before counts its surfaces as ordinary data", async () => {
    await showAndAdd();
    await waitData([DATA_ID, "surface-1"]);
    const saved = await savedStores();
    Reflect.deleteProperty(saved, "topography");
    const reopened = await reopen(saved);
    await waitData([DATA_ID, "surface-1"]);

    expect(reopened.buildRequest).toHaveBeenLastCalledWith(
      expect.objectContaining({ bounds: SURFACE_BOUNDS }),
    );
  });
});

describe("added topography in a chosen area", () => {
  test("the chosen area stays, even when the surface goes a little beyond it", async () => {
    const mocks = createTopographyMocks();
    await setupTopography(mocks);
    useCrsStore().setChosenArea(CHOSEN);
    await settle();
    mocks.buildRequest.mockClear();
    await showAndAdd();
    await waitData([DATA_ID, "surface-1"]);

    expect(useCrsStore().mapArea?.bounds).toStrictEqual(DATA_BOUNDS);
    expect(useTopographyStore().shown).toBe(false);
    expect(mocks.buildRequest).not.toHaveBeenCalled();
  });

  test("the chosen area stays without any other data, and a second + is the same area", async () => {
    const mocks = createTopographyMocks();
    await setupTopography(mocks);
    useCrsStore().setChosenArea(CHOSEN);
    await useDataStore().deleteItem(DATA_ID);
    await settle();
    mocks.buildRequest.mockClear();
    await showAndAdd();
    await waitData(["surface-1"]);
    await showAndAdd();
    await waitData(["surface-1", "surface-2"]);

    expect(mocks.topographyRequest.mock.calls.map(([params]) => params.bounds)).toStrictEqual([
      DATA_BOUNDS,
      DATA_BOUNDS,
    ]);
    expect(mocks.buildRequest).not.toHaveBeenCalled();
  });
});
