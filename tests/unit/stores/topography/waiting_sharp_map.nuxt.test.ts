// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  NEAR,
  closeViewers,
  look,
  openViewer,
  wait,
} from "@ogw_tests/unit/helpers/topography_view";
import {
  OF_THE_DATA,
  OF_THE_FIRST,
  OF_THE_SECOND,
  OTHER_SIDE,
  type WaitingGround,
  setupWaitingGround,
} from "@ogw_tests/unit/helpers/waiting_ground";
import { VIEWER, createTopographyMocks } from "@ogw_tests/unit/helpers/topography_mocks";
import { mockAs } from "@ogw_tests/utils";
import { useBasemapDetailStore } from "@ogw_front/stores/basemap_detail";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useTopographyStore } from "@ogw_front/stores/topography";

vi.setConfig({ testTimeout: 10_000 });

const LONGEST_WAIT = 2000;
const THIRD_SIDE = 128;
const OTHER_VIEWER = "viewer_2";

describe("the sharper map of a ground dropped while it waits", () => {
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

  function shownArea(viewerId: string = VIEWER): Record<string, number> | undefined {
    return ground.maps.areaOf(useBasemapDetailStore(viewerId).detailId);
  }

  test("the eye turned off: the sharper map stays the one of the data", async () => {
    const release = await ground.startFirst();

    expect(shownArea()).toStrictEqual(OF_THE_DATA);

    await useTopographyStore().setShown(false);
    release();
    await wait();

    expect(seen()).toStrictEqual([]);
    expect(shownArea()).toStrictEqual(OF_THE_DATA);
  });

  test("the eye turned off once shown without its map: nothing sharp is asked for it", async () => {
    const release = ground.maps.holdBase();
    void useBasemapStore().rebuild();
    void useTopographyStore().setShown(true);
    await wait(LONGEST_WAIT);
    await useTopographyStore().setShown(false);
    release();
    await wait();

    expect(ground.maps.sharpAreas()).toStrictEqual([OF_THE_DATA]);
    expect(shownArea()).toStrictEqual(OF_THE_DATA);
  });

  test("the eye turned off once shown without its sharper map: this one is dropped", async () => {
    const release = await ground.startFirst();
    await wait(LONGEST_WAIT);
    await useTopographyStore().setShown(false);
    await wait();
    release();
    await wait();

    expect(seen()).toStrictEqual(["surface-1"]);
    expect(shownArea()).toStrictEqual(OF_THE_DATA);
  });

  test("a newer ground that waits for the same base: it alone gets a sharper map", async () => {
    const release = ground.maps.holdBase();
    void useBasemapStore().rebuild();
    void useTopographyStore().setShown(true);
    await wait(0);
    void useTopographyStore().setMaxSide(OTHER_SIDE);
    await wait(0);
    release();
    await wait();

    expect(seen()).toStrictEqual(["surface-2"]);
    expect(ground.maps.sharpAreas()).toStrictEqual([OF_THE_SECOND]);
  });

  test("a newer ground that fails: the sharper map is again the one of the former ground", async () => {
    openViewer(OTHER_VIEWER);
    look({ distance: NEAR }, OTHER_VIEWER);
    const release = await ground.startSecond();
    mocks.topographyRequest.mockRejectedValueOnce(new Error("502"));
    release();
    void useTopographyStore().setMaxSide(THIRD_SIDE);
    await wait(LONGEST_WAIT);
    await wait();

    expect(ground.pictures.last()).toStrictEqual({ grounds: ["surface-1"], bare: [] });
    expect(shownArea()).toStrictEqual(OF_THE_FIRST);
    expect(shownArea(OTHER_VIEWER)).toStrictEqual(OF_THE_FIRST);
  });
});
