// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

// Local imports
import {
  CENTRE,
  GROUND,
  NEAR,
  NEAR_AREA,
  askedAreas,
  closeViewers,
  moveTo,
  setupFollowedView,
  surfaceOver,
  wait,
} from "@ogw_tests/unit/helpers/topography_view";
import { createTopographyMocks } from "@ogw_tests/unit/helpers/topography_mocks";
import { localCamera } from "@ogw_tests/unit/helpers/hybrid_scene";
import { mockAs } from "@ogw_tests/utils";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { useTopographyStore } from "@ogw_front/stores/topography";

vi.setConfig({ testTimeout: 10_000 });

const PART = { bounds: NEAR_AREA, margin: false, max_side: 512 };
const COARSE_SIDE = 128;

interface CameraSent {
  camera_options: { position: number[] };
}

describe("answers to a topography following the view", () => {
  let mocks = createTopographyMocks();

  // The near view, whose download the test answers itself
  async function zoomIn(): Promise<PromiseWithResolvers<Record<string, unknown>>> {
    const download = Promise.withResolvers<Record<string, unknown>>();
    mocks.topographyRequest.mockReturnValueOnce(download.promise);
    await moveTo({ distance: NEAR });
    return download;
  }

  beforeEach(async () => {
    mocks = createTopographyMocks();
    await setupFollowedView(mocks);
  });

  afterEach(closeViewers);

  test("after a + that fails, the view is followed again without moving the camera", async () => {
    const topographyStore = useTopographyStore();
    const added = Promise.withResolvers<unknown>();
    mocks.addRequest.mockReturnValueOnce(added.promise);
    const download = await zoomIn();
    const adding = topographyStore.addToProject();
    download.resolve(surfaceOver("surface-near", PART));
    await wait();

    expect(topographyStore.layerId).toBe("surface-1");

    added.reject(new Error("502"));
    await adding;
    await wait();

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA, NEAR_AREA]);
    expect(topographyStore).toMatchObject({ shown: true, adding: false, layerId: "surface-2" });
  });

  test("the eye turned off then on keeps the download that runs", async () => {
    const topographyStore = useTopographyStore();
    const download = await zoomIn();
    await topographyStore.setShown(false);
    await topographyStore.setShown(true);
    await flushPromises();

    expect(topographyStore.loading).toBe(true);

    download.resolve(surfaceOver("surface-near", PART));
    await wait();

    expect(askedAreas(mocks)).toStrictEqual([NEAR_AREA]);
    expect(topographyStore).toMatchObject({ loading: false, layerId: "surface-near" });
  });

  test("a surface whose light file cannot be read is reported, and the former one stays", async () => {
    const topographyStore = useTopographyStore();
    const report = vi.spyOn(useFeedbackStore(), "add_error");
    const download = await zoomIn();
    download.resolve({ ...surfaceOver("surface-near", PART), binary_light_viewable: "%" });
    await wait();
    await wait();

    expect(report).toHaveBeenCalledExactlyOnceWith(
      expect.anything(),
      "reading of Topography (IGN RGE ALTI)",
      expect.any(String),
      expect.any(String),
    );
    expect(topographyStore).toMatchObject({ shown: true, loading: false, layerId: "surface-1" });
    expect(askedAreas(mocks)).toHaveLength(1);
    expect(mocks.deleteRequest).toHaveBeenCalledExactlyOnceWith({ id: "surface-near" });
  });

  test("another resolution that fails keeps the surface and the eye, and is asked once", async () => {
    const topographyStore = useTopographyStore();
    mocks.topographyRequest.mockRejectedValueOnce(new Error("502"));
    await topographyStore.setMaxSide(COARSE_SIDE);
    await wait();
    await moveTo({ distance: NEAR });

    expect(topographyStore).toMatchObject({ shown: true, loading: false, layerId: "surface-1" });
    expect(topographyStore.shownSurface).toMatchObject({ id: "surface-1" });
    expect(mocks.topographyRequest).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ max_side: COARSE_SIDE }),
    );

    await topographyStore.setShown(false);
    await topographyStore.setShown(true);
    await wait();

    expect(mocks.topographyRequest).toHaveBeenLastCalledWith(
      expect.objectContaining({ max_side: COARSE_SIDE }),
    );
    expect(topographyStore.layerId).not.toBe("surface-1");
  });

  // The viewer moves its camera to what it draws: it is given back the one of the user
  test("the camera is not moved, and the viewer gets the same one", async () => {
    mocks.viewerRequest.mockClear();
    await moveTo({ distance: NEAR });
    const position = [CENTRE.x, CENTRE.y, GROUND + NEAR];
    const sent = mocks.viewerRequest.mock.calls.filter(([name]) => name === "update_camera");

    expect(useTopographyStore().layerId).toBe("surface-2");
    expect(localCamera().getPosition()).toStrictEqual(position);
    expect(localCamera().getFocalPoint()).toStrictEqual([CENTRE.x, CENTRE.y, GROUND]);
    expect(
      sent.map(([, params]) => mockAs<CameraSent>(params).camera_options.position),
    ).toStrictEqual([position]);
  });
});
