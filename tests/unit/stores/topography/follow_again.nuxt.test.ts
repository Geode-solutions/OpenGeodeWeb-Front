// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

// Local imports
import {
  NEAR,
  NEAR_AREA,
  REST,
  answerSurfaces,
  askedAreas,
  closeViewers,
  depthOf,
  look,
  moveTo,
  openViewer,
  resizeViewer,
  setupFollowedView,
  surfaceOver,
  wait,
} from "@ogw_tests/unit/helpers/topography_view";
import { answerViewer, createTopographyMocks } from "@ogw_tests/unit/helpers/topography_mocks";
import { useTopographyStore } from "@ogw_front/stores/topography";

vi.setConfig({ testTimeout: 10_000 });

const ELSEWHERE = { distance: NEAR, y: 1500 };
const PART = { bounds: NEAR_AREA, margin: false, max_side: 512 };
const MOST_REQUESTS = 3;
const HALF = 0.5;
const COARSE_SIDE = 128;
const MEDIUM_SIDE = 256;
// From there, with a narrow angle, the view depends much on the heights
const HIGH = { distance: 2700, angle: 10 };
const SCREEN_HEIGHT = 800;
const A_LITTLE_WIDER = 1100;
const WIDER = 1500;
const WIDEST = 2000;

describe("the same view asked again", () => {
  let mocks = createTopographyMocks();

  // The next download, which the test answers itself
  function nextDownload(): PromiseWithResolvers<Record<string, unknown>> {
    const download = Promise.withResolvers<Record<string, unknown>>();
    mocks.topographyRequest.mockReturnValueOnce(download.promise);
    return download;
  }

  // The near view, which the camera has left when its surface comes, for less time than it must rest
  async function leaveDuringDownload(id: string): Promise<void> {
    const download = nextDownload();
    await moveTo({ distance: NEAR });
    look(ELSEWHERE);
    download.resolve(surfaceOver(id, PART));
    await wait(REST / 2);
  }

  beforeEach(async () => {
    mocks = createTopographyMocks();
    await setupFollowedView(mocks);
  });

  afterEach(closeViewers);

  test("left during its download then shown again, it is asked again", async () => {
    const topographyStore = useTopographyStore();
    await leaveDuringDownload("surface-dropped");

    expect(mocks.deleteRequest).toHaveBeenCalledExactlyOnceWith({ id: "surface-dropped" });

    await moveTo({ distance: NEAR });

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA, NEAR_AREA]);
    expect(topographyStore.layerId).not.toBe("surface-1");
  });

  test("left again and again, it is asked three times at most", async () => {
    await leaveDuringDownload("surface-dropped-1");
    await leaveDuringDownload("surface-dropped-2");
    await leaveDuringDownload("surface-dropped-3");
    await leaveDuringDownload("surface-dropped-4");

    expect(askedAreas(mocks)).toHaveLength(MOST_REQUESTS);
  });

  test("a download that comes while the eye is turned on again is shown", async () => {
    const topographyStore = useTopographyStore();
    const download = nextDownload();
    await moveTo({ distance: NEAR });
    await topographyStore.setShown(false);
    const visible = Promise.withResolvers<unknown>();
    answerViewer(mocks, "visibility", async () => {
      await visible.promise;
    });
    const shown = topographyStore.setShown(true);
    await flushPromises();
    download.resolve(surfaceOver("surface-near", PART));
    await wait();
    visible.resolve({});
    await shown;
    await wait();

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA]);
    expect(topographyStore).toMatchObject({ loading: false, layerId: "surface-near" });
  });

  // Each surface has holes, and tells that the ground is lower than thought
  test("a resolution replaced by another one gives no more requests to the view", async () => {
    const topographyStore = useTopographyStore();
    answerSurfaces(mocks, (_bounds, count) => ({ lowest: depthOf(count - 1), missing: HALF }));
    const late = nextDownload();
    const replaced = topographyStore.setMaxSide(COARSE_SIDE);
    await flushPromises();
    await topographyStore.setMaxSide(MEDIUM_SIDE);
    // The back takes time to delete the surface that is no longer wanted
    const deleted = Promise.withResolvers<unknown>();
    mocks.deleteRequest.mockReturnValueOnce(deleted.promise);
    late.resolve(surfaceOver("surface-late", PART));
    await wait();
    mocks.topographyRequest.mockClear();
    await moveTo(HIGH);
    await wait();
    await wait();

    expect(mocks.deleteRequest).toHaveBeenCalledWith({ id: "surface-late" });
    expect(askedAreas(mocks)).toHaveLength(MOST_REQUESTS);

    deleted.resolve({});
    await replaced;
    await wait();
    await wait();

    expect(askedAreas(mocks)).toHaveLength(MOST_REQUESTS);
  });
});

describe("topography following the size of the viewer", () => {
  const WIDE = [WIDEST, SCREEN_HEIGHT] as const;
  const WIDE_AREA = { ...NEAR_AREA, x_min: -100, x_max: 1100 };
  let mocks = createTopographyMocks();

  beforeEach(async () => {
    mocks = createTopographyMocks();
    await setupFollowedView(mocks);
    await moveTo({ distance: NEAR });
    mocks.topographyRequest.mockClear();
  });

  afterEach(closeViewers);

  test("wider, the part it shows more is asked once its size rests", async () => {
    resizeViewer(WIDER, SCREEN_HEIGHT);
    await wait(REST - 1);
    resizeViewer(...WIDE);
    await wait(REST - 1);

    expect(askedAreas(mocks)).toStrictEqual([]);

    await wait(1);
    await wait();

    expect(askedAreas(mocks)).toStrictEqual([WIDE_AREA]);
  });

  test("a little wider, its surface still covers it and nothing is asked", async () => {
    resizeViewer(A_LITTLE_WIDER, SCREEN_HEIGHT);
    await wait();

    expect(askedAreas(mocks)).toStrictEqual([]);
  });

  test("the size of another viewer than the last one moved asks nothing", async () => {
    openViewer("viewer_2");
    await wait();
    resizeViewer(...WIDE, "viewer_2");
    await wait();

    expect(askedAreas(mocks)).toStrictEqual([]);
  });
});
