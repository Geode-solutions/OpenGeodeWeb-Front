// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

// Local imports
import {
  DATA_ID,
  VIEWER,
  answerViewer,
  createTopographyMocks,
  drawnOver,
  surfaceResponse,
} from "@ogw_tests/unit/helpers/topography_mocks";
import {
  WAIT,
  pendingDownload,
  setupTopography,
  showTopography,
} from "@ogw_tests/unit/helpers/topography_store";
import { useHybridDb } from "@ogw_internal/stores/hybrid_viewer/hybrid_db";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTopographyStore } from "@ogw_front/stores/topography";

vi.setConfig({ testTimeout: 10_000 });

const OTHER_SIDE = 1024;
const FARTHER = { x_min: 0, y_min: 0, x_max: 5000, y_max: 5000 };

describe("former topography, hidden while the new one is downloaded", () => {
  let mocks = createTopographyMocks();

  beforeEach(async () => {
    mocks = createTopographyMocks();
    await setupTopography(mocks);
  });

  // Shown, hidden, changed by the test, then shown again while the new download runs
  async function showAgainAfter(change: () => Promise<void> | void): Promise<{
    download: ReturnType<typeof pendingDownload>;
    shown: Promise<void>;
  }> {
    const topographyStore = await showTopography();
    await topographyStore.setShown(false);
    await change();
    mocks.viewerRequest.mockClear();
    const download = pendingDownload(mocks);
    const shown = topographyStore.setShown(true);
    await vi.waitFor(() => {
      expect(mocks.topographyRequest).toHaveBeenCalledExactlyOnceWith(expect.anything());
    }, WAIT);
    return { download, shown };
  }

  async function expectOnlyTheNewOne(
    download: ReturnType<typeof pendingDownload>,
    shown: Promise<void>,
  ): Promise<void> {
    const topographyStore = useTopographyStore();

    expect(topographyStore.shownSurface).toBeUndefined();

    await topographyStore.addToProject();

    expect(mocks.addRequest).not.toHaveBeenCalled();

    download.resolve(surfaceResponse("surface-2"));
    await shown;

    expect(topographyStore.shownSurface).toMatchObject({ id: "surface-2" });
  }

  test("after another resolution is chosen, only the new one is offered", async () => {
    const { download, shown } = await showAgainAfter(async () => {
      await useTopographyStore().setMaxSide(OTHER_SIDE);
    });
    await expectOnlyTheNewOne(download, shown);

    expect(mocks.viewerRequest).not.toHaveBeenCalledWith(
      "visibility",
      expect.objectContaining({ id: "surface-1", visibility: true }),
    );
  });

  test("after the area changed, only the new one is offered", async () => {
    const { download, shown } = await showAgainAfter(async () => {
      useHybridDb(VIEWER)[DATA_ID] = drawnOver(FARTHER);
      await flushPromises();
    });
    await expectOnlyTheNewOne(download, shown);

    expect(useTopographyStore().layerId).toBe("surface-2");
  });

  test("after a failure, the eye turned on again downloads, even while the viewer hides it", async () => {
    const { download, shown } = await showAgainAfter(async () => {
      await useTopographyStore().setMaxSide(OTHER_SIDE);
    });
    const hidden = Promise.withResolvers<unknown>();
    answerViewer(mocks, "visibility", async () => {
      await hidden.promise;
    });
    download.reject(new Error("502"));
    await flushPromises();
    mocks.topographyRequest.mockResolvedValueOnce(surfaceResponse("surface-2"));
    const again = useTopographyStore().setShown(true);
    await flushPromises();
    hidden.resolve({});
    await Promise.all([shown, again]);

    expect(useTopographyStore()).toMatchObject({ shown: true, layerId: "surface-2" });
  });

  test("shown, the former one stays offered until the new one is there", async () => {
    const topographyStore = await showTopography();
    const download = pendingDownload(mocks);
    const replacing = topographyStore.setMaxSide(OTHER_SIDE);
    await flushPromises();

    expect(topographyStore.shownSurface).toMatchObject({ id: "surface-1" });

    download.resolve(surfaceResponse("surface-2"));
    await replacing;

    expect(topographyStore.shownSurface).toMatchObject({ id: "surface-2" });
  });
});

describe("drawing of the topography", () => {
  test("it loads until the surface is drawn", async () => {
    const mocks = createTopographyMocks();
    await setupTopography(mocks);
    const drawn = Promise.withResolvers<unknown>();
    answerViewer(mocks, "add_to_viewer", async () => {
      await drawn.promise;
    });
    const topographyStore = useTopographyStore();
    const shown = topographyStore.setShown(true);
    await vi.waitFor(() => {
      expect(mocks.viewerRequest).toHaveBeenCalledWith(
        "add_to_viewer",
        expect.objectContaining({ id: "surface-1" }),
      );
    }, WAIT);

    expect(topographyStore.loading).toBe(true);

    drawn.resolve({});
    await shown;

    expect(topographyStore.loading).toBe(false);
  });

  test("it is hidden in the viewers until it is shown: abandoned meanwhile, it was never seen", async () => {
    const mocks = createTopographyMocks();
    await setupTopography(mocks);
    const drawn = Promise.withResolvers<unknown>();
    answerViewer(mocks, "add_to_viewer", async () => {
      await drawn.promise;
    });
    const topographyStore = useTopographyStore();
    const shown = topographyStore.setShown(true);
    await vi.waitFor(() => {
      expect(mocks.viewerRequest).toHaveBeenCalledWith(
        "add_to_viewer",
        expect.objectContaining({ id: "surface-1" }),
      );
    }, WAIT);
    await topographyStore.setShown(false);
    drawn.resolve({});
    await shown;

    expect(mocks.deleteRequest).toHaveBeenCalledExactlyOnceWith({ id: "surface-1" });
    expect(mocks.viewerRequest).toHaveBeenCalledWith("visibility", {
      viewer_id: VIEWER,
      id: "surface-1",
      visibility: false,
    });
    expect(mocks.viewerRequest).not.toHaveBeenCalledWith(
      "visibility",
      expect.objectContaining({ visibility: true }),
    );
  });

  test("the viewers are drawn again once it goes with the last georeferenced data", async () => {
    await setupTopography(createTopographyMocks());
    const topographyStore = await showTopography();

    expect(topographyStore.layerId).toBe("surface-1");

    const hybridDb = useHybridDb(VIEWER);
    Reflect.deleteProperty(hybridDb, DATA_ID);
    const render = vi.spyOn(useHybridViewerStore(VIEWER), "remoteRender").mockClear();
    await vi.waitFor(() => {
      expect(topographyStore.layerId).toBeUndefined();
    }, WAIT);
    await flushPromises();

    expect(render).toHaveBeenCalledWith();
  });
});
