// Third party imports
import { afterEach, describe, expect, test, vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { mountEmptyScene, setupViewer } from "@ogw_tests/unit/helpers/camera_viewer";
import { BOUNDS } from "@ogw_tests/unit/helpers/chosen_area";
import type { CameraOptions } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import { focusCameraOnMap } from "@ogw_internal/stores/hybrid_viewer/camera_map";
import { mockAs } from "@ogw_tests/utils";
import { useHybridViewerCamera } from "@ogw_internal/stores/hybrid_viewer/camera";
import { useHybridViewerCore } from "@ogw_internal/stores/hybrid_viewer/core";
import { visibleMapArea } from "@ogw_front/utils/visible_map_area";

vi.setConfig({ testTimeout: 10_000 });

const PRECISION = 6;
const SQUARE = 1;

interface CameraRequest {
  schema: unknown;
  params: { camera_options: CameraOptions };
}

// The camera sent to the viewer for the map, while the local scene has no actor
async function sentCamera(): Promise<CameraOptions> {
  const request = setupViewer();
  mountEmptyScene();
  focusCameraOnMap("viewer_1", BOUNDS);
  await useHybridViewerCamera("viewer_1").remoteCameraSynced();
  const { update_camera } = viewer_schemas.opengeodeweb_viewer.viewer;
  const calls = request.mock.calls.map(([call]) => mockAs<CameraRequest>(call));
  const cameras = calls.filter(({ schema }) => schema === update_camera);

  expect(cameras).toHaveLength(1);

  return mockAs<CameraRequest>(cameras[0]).params.camera_options;
}

describe("camera on the map of a chosen area", () => {
  afterEach(() => {
    useHybridViewerCore("viewer_1").genericRenderWindow.value = undefined;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  test("looks straight down on the center of the map, north up", async () => {
    const { focal_point, position, view_up } = await sentCamera();
    const centerX = (BOUNDS.x_min + BOUNDS.x_max) / 2;
    const centerY = (BOUNDS.y_min + BOUNDS.y_max) / 2;

    expect(focal_point).toStrictEqual([centerX, centerY, 0]);
    expect(position[0]).toBeCloseTo(centerX, PRECISION);
    expect(position[1]).toBeCloseTo(centerY, PRECISION);
    expect(position[2]).toBeGreaterThan(0);
    expect(view_up).toStrictEqual([0, 1, 0]);
  });

  test("shows the whole map, within the clipping range", async () => {
    const camera = await sentCamera();

    expect(visibleMapArea(camera, SQUARE, 0, BOUNDS)).toStrictEqual(BOUNDS);

    const [near, far] = camera.clipping_range;

    expect(near).toBeLessThan(camera.distance);
    expect(far).toBeGreaterThan(camera.distance);
  });

  test("does nothing in a viewer not shown yet", () => {
    const request = setupViewer();
    focusCameraOnMap("viewer_1", BOUNDS);

    expect(request).not.toHaveBeenCalled();
  });
});
