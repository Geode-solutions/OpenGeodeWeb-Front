// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

// Local imports
import {
  DATA_BOUNDS,
  DATA_ID,
  VIEWER,
  createTopographyMocks,
  drawnOver,
  surfaceResponse,
} from "@ogw_tests/unit/helpers/topography_mocks";
import {
  pendingDownload,
  setupTopography,
  showTopography,
} from "@ogw_tests/unit/helpers/topography_store";
import { useHybridDb } from "@ogw_internal/stores/hybrid_viewer/hybrid_db";
import { useTopographyStore } from "@ogw_front/stores/topography";

vi.setConfig({ testTimeout: 10_000 });

const OTHER_SIDE = 256;
const DEFAULT_SIDE = 512;
const FARTHER = { ...DATA_BOUNDS, x_max: 5000 };

describe("answer no longer wanted", () => {
  let mocks = createTopographyMocks();

  // The first download, which the test answers itself
  async function startDownload(): Promise<{
    download: ReturnType<typeof pendingDownload>;
    shown: Promise<void>;
  }> {
    const download = pendingDownload(mocks);
    const shown = useTopographyStore().setShown(true);
    await flushPromises();
    return { download, shown };
  }

  beforeEach(async () => {
    mocks = createTopographyMocks();
    await setupTopography(mocks);
  });

  test("after the eye is turned off, it is deleted and never drawn", async () => {
    const { download, shown } = await startDownload();
    const topographyStore = useTopographyStore();
    await topographyStore.setShown(false);

    expect(topographyStore.loading).toBe(false);

    download.resolve(surfaceResponse("surface-1"));
    await shown;

    expect(topographyStore.layerId).toBeUndefined();
    expect(mocks.deleteRequest).toHaveBeenCalledExactlyOnceWith({ id: "surface-1" });
    expect(mocks.viewerRequest).not.toHaveBeenCalledWith(
      "add_to_viewer",
      expect.objectContaining({ id: "surface-1" }),
    );
  });

  test("with the eye off then on again, the running download answers", async () => {
    const { download, shown } = await startDownload();
    const topographyStore = useTopographyStore();
    await topographyStore.setShown(false);
    const again = topographyStore.setShown(true);
    download.resolve(surfaceResponse("surface-1"));
    await Promise.all([shown, again]);

    expect(topographyStore.layerId).toBe("surface-1");
    expect(mocks.topographyRequest).toHaveBeenCalledExactlyOnceWith(expect.anything());
    expect(mocks.deleteRequest).not.toHaveBeenCalled();
  });

  test("after another resolution is asked, only the last one is shown", async () => {
    const { download, shown } = await startDownload();
    mocks.topographyRequest.mockResolvedValueOnce(surfaceResponse("surface-2"));
    const topographyStore = useTopographyStore();
    await topographyStore.setMaxSide(OTHER_SIDE);

    expect(topographyStore.layerId).toBe("surface-2");

    download.resolve(surfaceResponse("surface-1"));
    await shown;

    expect(topographyStore.layerId).toBe("surface-2");
    expect(mocks.deleteRequest).toHaveBeenCalledExactlyOnceWith({ id: "surface-1" });
  });

  test("back to a resolution still downloading, it is not asked again", async () => {
    const { download, shown } = await startDownload();
    const other = Promise.withResolvers<Record<string, unknown>>();
    mocks.topographyRequest.mockReturnValueOnce(other.promise);
    const topographyStore = useTopographyStore();
    const second = topographyStore.setMaxSide(OTHER_SIDE);
    await flushPromises();
    const third = topographyStore.setMaxSide(DEFAULT_SIDE);
    download.resolve(surfaceResponse("surface-1"));
    other.resolve(surfaceResponse("surface-2"));
    await Promise.all([shown, second, third]);

    expect(mocks.topographyRequest).toHaveBeenCalledTimes(2);
    expect(topographyStore.layerId).toBe("surface-1");
    expect(mocks.deleteRequest).toHaveBeenCalledExactlyOnceWith({ id: "surface-2" });
  });

  test("after a new project, it is deleted", async () => {
    const { download, shown } = await startDownload();
    const topographyStore = useTopographyStore();
    topographyStore.reset();
    download.resolve(surfaceResponse("surface-1"));
    await shown;

    expect(topographyStore).toMatchObject({ layerId: undefined, shown: false, loading: false });
    expect(mocks.deleteRequest).toHaveBeenCalledExactlyOnceWith({ id: "surface-1" });
  });
});

describe("topography when the data change", () => {
  test("another extent downloads it again, and the former surface is deleted", async () => {
    const mocks = createTopographyMocks();
    await setupTopography(mocks);
    const topographyStore = await showTopography();
    useHybridDb(VIEWER)[DATA_ID] = drawnOver(FARTHER);
    await vi.waitFor(
      () => {
        expect(topographyStore.layerId).toBe("surface-2");
      },
      { timeout: 5000 },
    );
    await flushPromises();

    expect(mocks.topographyRequest).toHaveBeenLastCalledWith(
      expect.objectContaining({ bounds: FARTHER }),
    );
    expect(mocks.deleteRequest).toHaveBeenCalledExactlyOnceWith({ id: "surface-1" });
  });
});
