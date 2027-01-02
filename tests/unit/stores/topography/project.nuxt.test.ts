// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

// Local imports
import { WAIT, setupTopography, showTopography } from "@ogw_tests/unit/helpers/topography_store";
import { reopen, savedStores } from "@ogw_tests/unit/helpers/topography_project";
import { createTopographyMocks } from "@ogw_tests/unit/helpers/topography_mocks";
import { projectOwners } from "@ogw_front/composables/project_manager_helpers/owners";
import { useTopographyStore } from "@ogw_front/stores/topography";

vi.setConfig({ testTimeout: 10_000 });

vi.mock(import("@ogw_front/composables/project_manager_helpers/viewer_session"), () => ({
  importProjectToViewer: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  releaseViewerDatabase: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
}));

const SIDE = 256;
const HALF = 0.5;

describe("project with a topography", () => {
  beforeEach(async () => {
    await setupTopography(createTopographyMocks());
  });

  test("saves its eye, resolution and opacity only", async () => {
    const topographyStore = await showTopography();
    await topographyStore.setMaxSide(SIDE);
    await topographyStore.setOpacity(HALF);
    const saved = await savedStores();

    expect(saved.topography).toStrictEqual({
      version: 1,
      state: { shown: true, max_side: SIDE, opacity: HALF },
    });
    expect(JSON.stringify(saved)).not.toContain("surface-");
  });

  test("opened again with the eye on, it is downloaded again", async () => {
    const topographyStore = await showTopography();
    await topographyStore.setMaxSide(SIDE);
    const mocks = await reopen(await savedStores());
    await vi.waitFor(() => {
      expect(useTopographyStore().layerId).toBe("surface-1");
    }, WAIT);

    expect(mocks.topographyRequest).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ max_side: SIDE }),
    );
  });

  test("opened again with the eye off, it asks nothing", async () => {
    const topographyStore = await showTopography();
    await topographyStore.setMaxSide(SIDE);
    await topographyStore.setOpacity(HALF);
    await topographyStore.setShown(false);
    const mocks = await reopen(await savedStores());
    await flushPromises();

    expect(useTopographyStore()).toMatchObject({ shown: false, maxSide: SIDE, opacity: HALF });
    expect(mocks.providersRequest).not.toHaveBeenCalled();
  });

  test("a project that never had one holds nothing about it, and opens with it off", async () => {
    useTopographyStore();
    const saved = await savedStores();

    expect(saved).not.toHaveProperty("topography");

    const mocks = await reopen(saved);

    expect(useTopographyStore().shown).toBe(false);
    expect(mocks.providersRequest).not.toHaveBeenCalled();
  });

  test("with the option off, nothing is asked and the next save keeps the choices", async () => {
    await showTopography();
    const mocks = await reopen(await savedStores(), { option: false });

    expect(mocks.providersRequest).not.toHaveBeenCalled();
    await expect(savedStores()).resolves.toHaveProperty("topography.state.shown", true);
  });

  test("the running app reads the topography of a project", () => {
    expect(projectOwners().stores).toHaveProperty("topography.snapshotVersion", 1);
  });
});
