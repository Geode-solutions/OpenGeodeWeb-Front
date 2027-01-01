// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

// Local imports
import {
  DATA_BOUNDS,
  DATA_ID,
  FRANCE,
  UNITED_STATES,
  VIEWER,
  createTopographyMocks,
  surfaceResponse,
} from "@ogw_tests/unit/helpers/topography_mocks";
import {
  pendingDownload,
  setupTopography,
  showTopography,
} from "@ogw_tests/unit/helpers/topography_store";
import { LAMBERT } from "@ogw_tests/unit/helpers/crs";
import { useDataStore } from "@ogw_front/stores/data";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { useTopographyStore } from "@ogw_front/stores/topography";
import { useTreeviewStore } from "@ogw_front/stores/treeview";
import { useViewersStore } from "@ogw_front/stores/viewers";

vi.setConfig({ testTimeout: 10_000 });

const DEFAULT_SIDE = 512;
const OTHER_SIDE = 256;
const HALF = 0.5;
const MISSING = 0.25;
const AREA = { bounds: DATA_BOUNDS, crs: LAMBERT };

describe("topography shown for the first time", () => {
  let mocks = createTopographyMocks();

  beforeEach(async () => {
    mocks = createTopographyMocks();
    await setupTopography(mocks);
  });

  test("asks the heights of the area from every provider listed for it", async () => {
    mocks.providersRequest.mockResolvedValue({ providers: [FRANCE, UNITED_STATES] });
    await showTopography();

    expect(mocks.providersRequest).toHaveBeenCalledExactlyOnceWith({
      ...AREA,
      max_side: DEFAULT_SIDE,
    });
    expect(mocks.topographyRequest).toHaveBeenCalledExactlyOnceWith({
      ...AREA,
      max_side: DEFAULT_SIDE,
      sources: [FRANCE.id, UNITED_STATES.id],
    });
  });

  test("loads until the surface is there", async () => {
    const download = pendingDownload(mocks);
    const topographyStore = useTopographyStore();
    const shown = topographyStore.setShown(true);
    await flushPromises();

    expect(topographyStore.loading).toBe(true);

    download.resolve(surfaceResponse("surface-1"));
    await shown;

    expect(topographyStore.loading).toBe(false);
  });

  test("draws the surface in the viewers, and never makes it a data of the project", async () => {
    const topographyStore = await showTopography();

    expect(topographyStore.shownSurface).toMatchObject({ id: "surface-1" });
    expect(mocks.viewerRequest).toHaveBeenCalledWith("add_to_viewer", {
      viewer_id: VIEWER,
      id: "surface-1",
    });
    expect(useDataStore().items.map((item) => item.data_id)).toStrictEqual([DATA_ID]);
    expect(useTreeviewStore(VIEWER).selection).toStrictEqual([DATA_ID]);
  });

  test("two identical requests at once send one", async () => {
    const topographyStore = useTopographyStore();
    const shown = topographyStore.setShown(true);
    const second = topographyStore.setShown(true);
    await flushPromises();
    await Promise.all([shown, second]);

    expect(topographyStore.layerId).toBe("surface-1");
    expect(mocks.topographyRequest).toHaveBeenCalledExactlyOnceWith(expect.anything());
  });

  test("hidden then shown again, it sends no download", async () => {
    const topographyStore = await showTopography();
    await topographyStore.setShown(false);

    expect(topographyStore.shownSurface).toBeUndefined();
    expect(mocks.viewerRequest).toHaveBeenLastCalledWith("visibility", {
      viewer_id: VIEWER,
      id: "surface-1",
      visibility: false,
    });

    await topographyStore.setShown(true);

    expect(topographyStore.shownSurface).toMatchObject({ id: "surface-1" });
    expect(mocks.providersRequest).toHaveBeenCalledExactlyOnceWith(expect.anything());
    expect(mocks.topographyRequest).toHaveBeenCalledExactlyOnceWith(expect.anything());
  });

  test("its opacity changes without any download, and stays for the next surface", async () => {
    const topographyStore = await showTopography();
    await topographyStore.setOpacity(HALF);

    expect(mocks.viewerRequest).toHaveBeenLastCalledWith("opacity", {
      viewer_id: VIEWER,
      id: "surface-1",
      opacity: HALF,
    });
    expect(mocks.topographyRequest).toHaveBeenCalledExactlyOnceWith(expect.anything());

    await topographyStore.setMaxSide(OTHER_SIDE);

    expect(mocks.viewerRequest).toHaveBeenCalledWith("opacity", {
      viewer_id: VIEWER,
      id: "surface-2",
      opacity: HALF,
    });
  });

  test("is drawn in a viewer opened later", async () => {
    await showTopography();
    const other = { id: "viewer_2", name: "Viewer 2", view_id: "view_2" };
    const viewersStore = useViewersStore();
    viewersStore.viewers = [...viewersStore.viewers, other];
    await flushPromises();

    expect(mocks.viewerRequest).toHaveBeenCalledWith("add_to_viewer", {
      viewer_id: other.id,
      id: "surface-1",
    });
  });
});

describe("topography that cannot be downloaded", () => {
  let mocks = createTopographyMocks();

  beforeEach(async () => {
    mocks = createTopographyMocks();
    await setupTopography(mocks);
  });

  test("a failure leaves no surface, and can be tried again", async () => {
    mocks.topographyRequest.mockReset();
    mocks.topographyRequest.mockRejectedValueOnce(new Error("502"));
    mocks.topographyRequest.mockResolvedValueOnce(surfaceResponse("surface-1"));
    const topographyStore = await showTopography();

    expect(topographyStore.layerId).toBeUndefined();
    expect(topographyStore.loading).toBe(false);
    expect(topographyStore.shown).toBe(false);

    await topographyStore.setShown(true);

    expect(topographyStore.layerId).toBe("surface-1");
  });

  test("an area no provider covers says so, without any download", async () => {
    mocks.providersRequest.mockResolvedValue({ providers: [] });
    const addWarning = vi.spyOn(useFeedbackStore(), "add_warning");
    await useTopographyStore().setShown(true);

    expect(addWarning).toHaveBeenCalledExactlyOnceWith(expect.anything());
    expect(useTopographyStore().shown).toBe(false);
    expect(mocks.topographyRequest).not.toHaveBeenCalled();
  });

  test("the share of the area without height is told over 10 %", async () => {
    mocks.topographyRequest.mockReset();
    mocks.topographyRequest.mockResolvedValueOnce(surfaceResponse("surface-1", MISSING));
    const addWarning = vi.spyOn(useFeedbackStore(), "add_warning");
    await showTopography();

    expect(addWarning).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("25"));
  });
});

describe("topography that is not available", () => {
  test("without georeferenced data, nothing is asked", async () => {
    const mocks = createTopographyMocks();
    await setupTopography(mocks, { crs: undefined });
    const topographyStore = useTopographyStore();
    await topographyStore.setShown(true);

    expect(topographyStore.available).toBe(false);
    expect(mocks.providersRequest).not.toHaveBeenCalled();
  });

  test("with the option off, nothing is asked", async () => {
    const mocks = createTopographyMocks();
    await setupTopography(mocks, { option: false });
    const topographyStore = useTopographyStore();
    await topographyStore.setShown(true);

    expect(topographyStore.available).toBe(false);
    expect(mocks.providersRequest).not.toHaveBeenCalled();
  });
});
