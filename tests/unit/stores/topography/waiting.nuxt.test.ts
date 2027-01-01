// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { DATA_ID, VIEWER, createTopographyMocks } from "@ogw_tests/unit/helpers/topography_mocks";
import {
  NEAR,
  closeViewers,
  look,
  openViewer,
  wait,
} from "@ogw_tests/unit/helpers/topography_view";
import { type WaitingGround, setupWaitingGround } from "@ogw_tests/unit/helpers/waiting_ground";
import { UTM } from "@ogw_tests/unit/helpers/crs";
import { isViewerScopeAlive } from "@ogw_internal/stores/viewers/viewer_scope";
import { mockAs } from "@ogw_tests/utils";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDataStore } from "@ogw_front/stores/data";
import { useTopographyStore } from "@ogw_front/stores/topography";
import { useViewersStore } from "@ogw_front/stores/viewers";

vi.setConfig({ testTimeout: 10_000 });

const LONGEST_WAIT = 2000;
const OTHER_VIEWER = "viewer_2";
const HALF = 0.5;

describe("while a ground waits for its map", () => {
  let mocks = createTopographyMocks();
  let ground = mockAs<WaitingGround>({});

  beforeEach(async () => {
    mocks = createTopographyMocks();
    ground = await setupWaitingGround(mocks);
  });

  afterEach(closeViewers);

  function seen(): string[] {
    return [...new Set(ground.pictures.all.flatMap(({ grounds }) => grounds))];
  }

  test("a new base is applied when the ground is shown: it is draped on it", async () => {
    await ground.startSecond();
    const release = ground.pictures.hold("apply_basemap");
    void useBasemapStore().setMaps(["plan"]);
    await wait(LONGEST_WAIT);

    expect(ground.pictures.last()?.grounds).toStrictEqual(["surface-2"]);

    release();
    await wait();

    expect(useBasemapStore().basemapId).toBe("basemap-2");
    expect(ground.pictures.last()).toStrictEqual({ grounds: ["surface-2"], bare: [] });
    expect(ground.pictures.all.filter(({ bare }) => bare.length > 0)).toStrictEqual([]);
  });

  test("the first base is applied when the ground is shown: it is draped on it", async () => {
    const release = ground.pictures.hold("apply_basemap");
    void useBasemapStore().rebuild();
    void useTopographyStore().setShown(true);
    await wait(LONGEST_WAIT);
    release();
    await wait();

    expect(ground.pictures.last()).toStrictEqual({ grounds: ["surface-1"], bare: [] });
  });

  test("a viewer closed: it is not opened again", async () => {
    openViewer(OTHER_VIEWER);
    look({ distance: NEAR }, OTHER_VIEWER);
    const release = ground.maps.holdBase();
    void useBasemapStore().rebuild();
    void useTopographyStore().setShown(true);
    await wait(0);
    await useViewersStore().closeViewer(OTHER_VIEWER);
    release();
    await wait();

    expect(ground.pictures.last()).toStrictEqual({ grounds: ["surface-1"], bare: [] });
    expect(isViewerScopeAlive(OTHER_VIEWER)).toBe(false);
  });

  test("a viewer opened: it shows the ground too", async () => {
    const release = await ground.startFirst();
    openViewer(OTHER_VIEWER);
    await wait(0);
    release();
    await wait();

    expect(ground.pictures.last()).toStrictEqual({ grounds: ["surface-1"], bare: [] });
    expect(mocks.viewerRequest).toHaveBeenCalledWith("visibility", {
      viewer_id: OTHER_VIEWER,
      id: "surface-1",
      visibility: true,
    });
  });

  test("the ground shown is added to the project: the new one is never seen", async () => {
    const release = await ground.startSecond();
    await useTopographyStore().addToProject();
    release();
    await wait();

    expect(seen()).toStrictEqual(["surface-1"]);
    expect(mocks.deleteRequest).toHaveBeenCalledWith({ id: "surface-2" });
    expect(mocks.deleteRequest).not.toHaveBeenCalledWith({ id: "surface-1" });
    expect(useTopographyStore()).toMatchObject({ shown: false, layerId: undefined });
  });

  test("the opacity changes: the ground is shown with the last one", async () => {
    const release = await ground.startFirst();
    await useTopographyStore().setOpacity(HALF);
    release();
    await wait();

    expect(ground.pictures.last()).toStrictEqual({ grounds: ["surface-1"], bare: [] });
    expect(mocks.viewerRequest).toHaveBeenCalledWith("opacity", {
      viewer_id: VIEWER,
      id: "surface-1",
      opacity: HALF,
    });
  });

  test("the project changes of CRS: the ground of the former one leaves", async () => {
    const release = await ground.startFirst();
    await useDataStore().updateItem(DATA_ID, { crs: UTM });
    useCrsStore().projectCrs = UTM;
    await wait();
    release();
    await wait();
    await wait(LONGEST_WAIT);

    expect(ground.pictures.last()).toStrictEqual({ grounds: ["surface-2"], bare: [] });
    expect(mocks.deleteRequest).toHaveBeenCalledWith({ id: "surface-1" });
  });
});
