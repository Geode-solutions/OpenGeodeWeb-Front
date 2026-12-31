// Third party imports
import { type MockInstance, afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { dot } from "@kitware/vtk.js/Common/Core/Math";

// Local imports
import { BOUNDS, chosenArea } from "@ogw_tests/unit/helpers/chosen_area";
import {
  CENTER,
  TOP_VIEW,
  lastSentCamera,
  mapInRange,
  mapView,
  viewDirection,
} from "@ogw_tests/unit/helpers/map_camera";
import { mountEmptyScene, setupViewer } from "@ogw_tests/unit/helpers/camera_viewer";
import { requireRenderWindow, useHybridViewerCore } from "@ogw_internal/stores/hybrid_viewer/core";
import type { CameraOptions } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import { ORIENTATIONS } from "@ogw_internal/stores/hybrid_viewer/camera_helpers";
import { entryWithBounds } from "@ogw_tests/unit/helpers/hybrid_parts";
import { focusCameraOnMap } from "@ogw_internal/stores/hybrid_viewer/camera_map";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { setupActivePinia } from "@ogw_tests/utils";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useHybridViewerCamera } from "@ogw_internal/stores/hybrid_viewer/camera";
import { useHybridViewerScene } from "@ogw_internal/stores/hybrid_viewer/scene";

vi.setConfig({ testTimeout: 10_000 });

const PRECISION = 6;
const DOLLY_OUT = 0.1;
const DATA_ID = "data";

describe("camera on the map of a chosen area", () => {
  let request: MockInstance = vi.fn<() => void>();
  let camera: ReturnType<typeof mountEmptyScene> | undefined = undefined;

  async function sentCamera(): Promise<CameraOptions> {
    await useHybridViewerCamera("viewer_1").remoteCameraSynced();
    return lastSentCamera(request);
  }

  // A data in local coordinates, far from the map
  function addLocalData(): void {
    const entry = entryWithBounds([0, 2, 0, 2, 0, 2]);
    useHybridViewerScene("viewer_1").hybridDb[DATA_ID] = entry;
    const { genericRenderWindow } = useHybridViewerCore("viewer_1");
    requireRenderWindow(genericRenderWindow).getRenderer().addActor(entry.actor);
  }

  beforeEach(() => {
    setupActivePinia();
    setDataItems([]);
    request = setupViewer();
    camera = mountEmptyScene();
  });

  afterEach(() => {
    Reflect.deleteProperty(useHybridViewerScene("viewer_1").hybridDb, DATA_ID);
    useHybridViewerCore("viewer_1").genericRenderWindow.value = undefined;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  test("looks straight down on the whole map, north up", async () => {
    focusCameraOnMap("viewer_1", BOUNDS);

    expect(mapView(await sentCamera())).toStrictEqual(TOP_VIEW);
  });

  test("does nothing in a viewer not shown yet", () => {
    useHybridViewerCore("viewer_1").genericRenderWindow.value = undefined;
    focusCameraOnMap("viewer_1", BOUNDS);

    expect(request).not.toHaveBeenCalled();
  });

  test("resetCamera brings the top view of the map back", async () => {
    useCrsStore().setChosenArea(chosenArea());
    camera?.setPosition(1, 0, 0);
    camera?.setViewUp(0, 0, 1);
    useHybridViewerCamera("viewer_1").resetCamera();

    expect(mapView(await sentCamera())).toStrictEqual(TOP_VIEW);
  });

  test.each(Object.entries(ORIENTATIONS))(
    "the %s orientation keeps the map in view",
    async (orientation, { position, view_up }) => {
      useCrsStore().setChosenArea(chosenArea());
      useHybridViewerCamera("viewer_1").setCameraOrientation(orientation);
      const options = await sentCamera();

      expect(options.focal_point).toStrictEqual(CENTER);
      expect(dot(viewDirection(options), position)).toBeCloseTo(-1, PRECISION);
      expect(dot(options.view_up, view_up)).toBeCloseTo(1, PRECISION);
      expect(mapInRange(options)).toBe(true);
    },
  );

  test("the clipping range follows the camera zoomed out on the map", async () => {
    useCrsStore().setChosenArea(chosenArea());
    useHybridViewerCamera("viewer_1").resetCamera();
    camera?.dolly(DOLLY_OUT);
    useHybridViewerCamera("viewer_1").syncRemoteCamera();

    expect(mapInRange(await sentCamera())).toBe(true);
  });

  test("an empty scene without a chosen area has nothing to frame", async () => {
    const position = camera?.getPosition();
    const clippingRange = camera?.getClippingRange();
    useHybridViewerCamera("viewer_1").resetCamera();
    const reset = await sentCamera();

    expect(reset.position).toStrictEqual(position);
    expect(reset.clipping_range).toStrictEqual(clippingRange);

    useHybridViewerCamera("viewer_1").setCameraOrientation("xplus");
    const oriented = await sentCamera();

    expect(oriented.focal_point).toStrictEqual([0, 0, 0]);
    expect(oriented.position).toStrictEqual([1, 0, 0]);
  });

  test("a scene with data frames the data, from where the camera is", async () => {
    useCrsStore().setChosenArea(chosenArea());
    addLocalData();
    camera?.setPosition(1, 0, 0);
    camera?.setViewUp(0, 0, 1);
    useHybridViewerCamera("viewer_1").resetCamera();
    const reset = await sentCamera();

    expect(reset.focal_point).toStrictEqual([1, 1, 1]);
    expect(reset.position[0]).toBeGreaterThan(1);
    expect(reset.view_up).toStrictEqual([0, 0, 1]);

    useHybridViewerCamera("viewer_1").setCameraOrientation("zplus");
    const oriented = await sentCamera();

    expect(oriented.focal_point).toStrictEqual([1, 1, 1]);
  });
});
