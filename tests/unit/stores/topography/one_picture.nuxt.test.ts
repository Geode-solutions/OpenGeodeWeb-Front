// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  NEAR,
  NEAR_AREA,
  answerSurfaces,
  closeViewers,
  look,
  moveTo,
  showViewer,
  wait,
} from "@ogw_tests/unit/helpers/topography_view";
import { type Pictures, recordPictures } from "@ogw_tests/unit/helpers/topography_pictures";
import {
  type TopographyMocks,
  VIEWER,
  createTopographyMocks,
} from "@ogw_tests/unit/helpers/topography_mocks";
import { setupTopography } from "@ogw_tests/unit/helpers/topography_store";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useTopographyStore } from "@ogw_front/stores/topography";

vi.setConfig({ testTimeout: 10_000 });

// The ground waits no longer for its map
const LONGEST_WAIT = 2000;
// A sharper map is asked once the camera has rested
const MAPS_REST = 250;
const OTHER_SIDE = 256;
const AROUND = { x_min: -5000, y_min: -5000, x_max: 5000, y_max: 5000 };
const GRID = { columns: 1, rows: 1, maps: [{ map: "satellite" }], failed_maps: [] };
const BASE = { ...GRID, id: "basemap-1", zoom: 10, bounds: AROUND };
const DETAIL = { ...GRID, id: "detail-1", zoom: 18, columns: 4, bounds: NEAR_AREA };

// A project seen whole from above, without any topography yet
async function setup(mocks: TopographyMocks): Promise<Pictures> {
  await setupTopography(mocks);
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  answerSurfaces(mocks);
  const pictures = recordPictures(mocks);
  showViewer(VIEWER);
  return pictures;
}

describe("a ground is only seen with its map", () => {
  let mocks = createTopographyMocks();
  let pictures: Pictures = { all: [], last: () => undefined };

  function wasSeen(id: string): boolean {
    return pictures.all.some(({ grounds }) => grounds.includes(id));
  }

  // The eye is turned on, and the ground came while the map is still downloaded
  async function startWithoutMap(): Promise<PromiseWithResolvers<unknown>> {
    const build = Promise.withResolvers<unknown>();
    mocks.buildRequest.mockReset();
    mocks.buildRequest.mockReturnValueOnce(build.promise).mockResolvedValue(DETAIL);
    void useBasemapStore().rebuild();
    void useTopographyStore().setShown(true);
    await wait(0);
    return build;
  }

  beforeEach(async () => {
    mocks = createTopographyMocks();
    mocks.buildRequest.mockReset();
    mocks.buildRequest.mockResolvedValueOnce(BASE).mockResolvedValue(DETAIL);
    pictures = await setup(mocks);
  });

  afterEach(closeViewers);

  test("at the first display", async () => {
    await useBasemapStore().rebuild();
    await useTopographyStore().setShown(true);
    await wait();

    expect(pictures.last()).toStrictEqual({ grounds: ["surface-1"], bare: [] });
    expect(pictures.all.filter(({ bare }) => bare.length > 0)).toStrictEqual([]);
  });

  test("when another one takes its place: one of them, never both, in every picture", async () => {
    await useBasemapStore().rebuild();
    await useTopographyStore().setShown(true);
    await wait();
    pictures.all.length = 0;
    await moveTo({ distance: NEAR });
    await wait();

    expect(pictures.last()).toStrictEqual({ grounds: ["surface-2"], bare: [] });
    expect(pictures.all.filter(({ grounds }) => grounds.length !== 1)).toStrictEqual([]);
    expect(pictures.all.filter(({ bare }) => bare.length > 0)).toStrictEqual([]);
  });

  test("the former one leaves the picture before the back has deleted it", async () => {
    await useBasemapStore().rebuild();
    await useTopographyStore().setShown(true);
    await wait();
    mocks.deleteRequest.mockReturnValue(Promise.withResolvers<unknown>().promise);
    await moveTo({ distance: NEAR });
    await wait();

    expect(pictures.last()).toStrictEqual({ grounds: ["surface-2"], bare: [] });
  });

  test("it waits for a map still downloaded, and loads until then", async () => {
    const build = await startWithoutMap();

    expect(useTopographyStore()).toMatchObject({ loading: true, layerId: undefined });
    expect(wasSeen("surface-1")).toBe(false);

    build.resolve(BASE);
    await wait(0);

    expect(useTopographyStore()).toMatchObject({ loading: false, layerId: "surface-1" });
    expect(pictures.last()).toStrictEqual({ grounds: ["surface-1"], bare: [] });
    expect(pictures.all.filter(({ bare }) => bare.length > 0)).toStrictEqual([]);
  });

  test("the map is too slow: the ground is shown without it after 2 s, then with it", async () => {
    const build = await startWithoutMap();
    await wait(LONGEST_WAIT - 1);

    expect(wasSeen("surface-1")).toBe(false);

    await wait(1);

    expect(pictures.last()).toStrictEqual({ grounds: ["surface-1"], bare: ["surface-1"] });

    build.resolve(BASE);
    await wait(0);

    expect(pictures.last()).toStrictEqual({ grounds: ["surface-1"], bare: [] });
  });

  test("the map fails: the ground is shown at once without it", async () => {
    const build = await startWithoutMap();
    build.reject(new Error("502"));
    await wait(0);

    expect(pictures.last()).toStrictEqual({ grounds: ["surface-1"], bare: ["surface-1"] });
  });

  test("the sharper map of the view is there with the ground, and asked once", async () => {
    await useBasemapStore().rebuild();
    const detail = Promise.withResolvers<unknown>();
    mocks.buildRequest.mockReset();
    mocks.buildRequest.mockReturnValueOnce(detail.promise);
    look({ distance: NEAR });
    void useTopographyStore().setShown(true);
    await wait(0);
    // The camera at rest wants it too
    await wait(MAPS_REST);

    expect(wasSeen("surface-1")).toBe(false);
    expect(mocks.buildRequest).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ margin: false }),
    );

    detail.resolve({ ...DETAIL, id: "detail-2" });
    await wait(0);

    expect(pictures.last()).toStrictEqual({ grounds: ["surface-1"], bare: [] });
  });
});

describe("a ground that waits for its map is no longer wanted", () => {
  let mocks = createTopographyMocks();
  let pictures: Pictures = { all: [], last: () => undefined };

  beforeEach(async () => {
    mocks = createTopographyMocks();
    pictures = await setup(mocks);
    mocks.buildRequest.mockReset();
    mocks.buildRequest.mockReturnValue(Promise.withResolvers<unknown>().promise);
    void useBasemapStore().rebuild();
    void useTopographyStore().setShown(true);
    await wait(0);
  });

  afterEach(closeViewers);

  function seen(): string[] {
    return [...new Set(pictures.all.flatMap(({ grounds }) => grounds))];
  }

  test("the eye turned off: it is never seen, and it is deleted", async () => {
    await useTopographyStore().setShown(false);
    await wait(LONGEST_WAIT);

    expect(seen()).toStrictEqual([]);
    expect(useTopographyStore()).toMatchObject({ shown: false, layerId: undefined });
    expect(mocks.viewerRequest).toHaveBeenCalledWith("deregister", { id: "surface-1" });
    expect(mocks.deleteRequest).toHaveBeenCalledExactlyOnceWith({ id: "surface-1" });
  });

  test("the eye turned off and on again: it is shown, and downloaded once", async () => {
    await useTopographyStore().setShown(false);
    void useTopographyStore().setShown(true);
    await wait(LONGEST_WAIT);

    expect(pictures.last()?.grounds).toStrictEqual(["surface-1"]);
    expect(mocks.topographyRequest).toHaveBeenCalledExactlyOnceWith(expect.anything());
    expect(mocks.deleteRequest).not.toHaveBeenCalled();
  });

  test("the project closed: nothing is shown, and nothing asked to the back already cleared", async () => {
    useBasemapStore().reset();
    useTopographyStore().reset();
    await wait(LONGEST_WAIT);

    expect(seen()).toStrictEqual([]);
    expect(useTopographyStore()).toMatchObject({ loading: false, layerId: undefined });
    expect(mocks.deleteRequest).not.toHaveBeenCalled();
  });

  test("a newer ground meanwhile: it alone is shown, and the first one is deleted", async () => {
    void useTopographyStore().setMaxSide(OTHER_SIDE);
    await wait(LONGEST_WAIT);
    await wait(LONGEST_WAIT);

    expect(seen()).toStrictEqual(["surface-2"]);
    expect(mocks.deleteRequest).toHaveBeenCalledExactlyOnceWith({ id: "surface-1" });
  });
});
