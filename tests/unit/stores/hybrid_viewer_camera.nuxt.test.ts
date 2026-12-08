// Third party imports
import { afterEach, describe, expect, test, vi } from "vitest";
import { normalize } from "@kitware/vtk.js/Common/Core/Math";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";
import { newInstance as vtkCamera } from "@kitware/vtk.js/Rendering/Core/Camera";

// Local imports
import {
  DISTANCE,
  VIEW_ANGLE,
  mountCamera,
  setupViewer,
} from "@ogw_tests/unit/helpers/camera_viewer";
import { cameraOffset, halfAngleRadians, vectorGap } from "@ogw_tests/unit/helpers/look_at";
import {
  centerCameraOnPosition,
  useHybridViewerCamera,
} from "@ogw_internal/stores/hybrid_viewer/camera";
import { requireRenderWindow, useHybridViewerCore } from "@ogw_internal/stores/hybrid_viewer/core";
import type { Vector3 } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import { mockAs } from "@ogw_tests/utils";
import { useHybridViewerScene } from "@ogw_internal/stores/hybrid_viewer/scene";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

vi.setConfig({ testTimeout: 10_000 });

const INITIAL_CAMERA_Z = 100;
const PICKED_X = 20;
const PICKED_Y = 30;
const PICKED_Z = 80;

describe("centerCameraOnPosition helper", () => {
  test("preserves distance along view direction and centers on picked position", () => {
    const camera = vtkCamera();
    camera.setPosition(0, 0, INITIAL_CAMERA_Z);
    camera.setFocalPoint(0, 0, 0);

    const pickedPosition: Vector3 = [PICKED_X, PICKED_Y, PICKED_Z];
    centerCameraOnPosition(camera, pickedPosition);

    expect(camera.getFocalPoint()).toStrictEqual(pickedPosition);
    expect(camera.getPosition()).toStrictEqual([PICKED_X, PICKED_Y, INITIAL_CAMERA_Z]);
    expect(camera.getDirectionOfProjection()).toStrictEqual([0, 0, -1]);
  });

  test("handles undefined inputs gracefully", () => {
    const camera = vtkCamera();
    camera.setPosition(0, 0, INITIAL_CAMERA_Z);
    camera.setFocalPoint(0, 0, 0);

    centerCameraOnPosition(undefined, [1, 2, 3]);
    centerCameraOnPosition(camera, undefined);

    expect(camera.getPosition()).toStrictEqual([0, 0, INITIAL_CAMERA_Z]);
    expect(camera.getFocalPoint()).toStrictEqual([0, 0, 0]);
  });
});

const PRECISION = 9;
const Z_SCALE = 2;
const CENTER: Vector3 = [1, 2, 3];
const DATA_ID = "data";
const UNIT_BOUNDS: [number, number, number, number, number, number] = [-1, 1, -1, 1, -1, 1];
const BLOCK_CENTER: Vector3 = [1, 1, 2];
// The block bounds stretched along z by Z_SCALE
const BLOCK_SCENE_BOUNDS: [number, number, number, number, number, number] = [0, 2, 0, 2, 0, 4];
// The farthest corner of the block bounds from its center, once stretched along z by Z_SCALE
const BLOCK_RADIUS = Math.hypot(1, 1, Z_SCALE);

// The vertical half view angle is the smaller one for the wide window of mountCamera
function fitDistance(radius: number): number {
  return radius / Math.sin(halfAngleRadians(VIEW_ANGLE));
}

function scaledOffset(direction: Vector3, distance: number): Vector3 {
  const unit: Vector3 = [...direction];
  normalize(unit);
  return [unit[0] * distance, unit[1] * distance, unit[2] * distance];
}

describe("lookAt and flipView", () => {
  afterEach(() => {
    useHybridViewerCore().is_moving.value = false;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  test("lookAt frames the center from the direction at the current distance", async () => {
    const request = setupViewer();
    const camera = mountCamera();

    await useHybridViewerCamera().lookAt({
      center: CENTER,
      direction: [1, 0, 0],
    });

    expect(vectorGap(camera.getFocalPoint(), CENTER)).toBeCloseTo(0, PRECISION);

    const offset = cameraOffset(camera.getPosition(), CENTER);

    expect(vectorGap(offset, [DISTANCE, 0, 0])).toBeCloseTo(0, PRECISION);
    expect(vectorGap(camera.getViewUp(), [0, 0, 1])).toBeCloseTo(0, PRECISION);

    await vi.waitFor(() => {
      expect(request).toHaveBeenCalledWith(
        expect.objectContaining({
          schema: viewer_schemas.opengeodeweb_viewer.viewer.update_camera,
        }),
      );
    });
  });

  test("lookAt converts the center, direction and view up to the z-scaled scene", async () => {
    setupViewer();
    const camera = mountCamera();
    useHybridViewerScene().zScale.value = Z_SCALE;

    await useHybridViewerCamera().lookAt({
      center: CENTER,
      direction: [0, 1, 1],
      viewUp: [0, -1, 1],
    });

    const sceneCenter: Vector3 = [CENTER[0], CENTER[1], CENTER[2] * Z_SCALE];
    const sceneDirection: Vector3 = [0, 1, 1 / Z_SCALE];

    expect(vectorGap(camera.getFocalPoint(), sceneCenter)).toBeCloseTo(0, PRECISION);

    const offset = cameraOffset(camera.getPosition(), sceneCenter);

    expect(vectorGap(offset, scaledOffset(sceneDirection, DISTANCE))).toBeCloseTo(0, PRECISION);
    // The scene view up (0, -1, 2) has no part along the scene direction (0, 1, 0.5)
    expect(vectorGap(camera.getViewUp(), scaledOffset([0, -1, Z_SCALE], 1))).toBeCloseTo(
      0,
      PRECISION,
    );
  });

  test("lookAt fits the object and centers on its bounds without a center", async () => {
    setupViewer();
    const camera = mountCamera();
    useHybridViewerScene().hybridDb[DATA_ID] = mockAs({
      actor: { getBounds: () => UNIT_BOUNDS },
    });

    await useHybridViewerCamera().lookAt({
      direction: [0, 0, 1],
      dataId: DATA_ID,
    });

    expect(vectorGap(camera.getFocalPoint(), [0, 0, 0])).toBeCloseTo(0, PRECISION);
    expect(camera.getDistance()).toBeCloseTo(fitDistance(Math.sqrt(3)), PRECISION);
  });

  test("lookAt fits blocks, whose viewer bounds are stretched along z", async () => {
    const request = setupViewer();
    const camera = mountCamera();
    useHybridViewerScene().zScale.value = Z_SCALE;
    useHybridViewerScene().hybridDb[DATA_ID] = mockAs({
      actor: { getBounds: () => UNIT_BOUNDS },
    });

    await useHybridViewerCamera().lookAt({
      direction: [0, 0, 1],
      dataId: DATA_ID,
      blockIds: [0],
    });

    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        schema: viewer_schemas.opengeodeweb_viewer.model.get_blocks_bounds,
      }),
    );
    expect(vectorGap(camera.getFocalPoint(), BLOCK_CENTER)).toBeCloseTo(0, PRECISION);
    expect(camera.getDistance()).toBeCloseTo(fitDistance(BLOCK_RADIUS), PRECISION);
  });

  test("lookAt without a center or an object throws", async () => {
    setupViewer();
    mountCamera();

    await expect(useHybridViewerCamera().lookAt({ direction: [0, 0, 1] })).rejects.toThrow(
      "center or a dataId",
    );
  });

  test("lookAt throws on an object unknown to the viewer", async () => {
    setupViewer();
    mountCamera();

    await expect(
      useHybridViewerCamera().lookAt({ direction: [0, 0, 1], dataId: DATA_ID }),
    ).rejects.toThrow(`No object ${DATA_ID} in the viewer`);
  });

  test("focusCameraOnObject frames the blocks with their bounds stretched along z", async () => {
    setupViewer();
    mountCamera();
    useHybridViewerScene().zScale.value = Z_SCALE;
    useHybridViewerScene().hybridDb[DATA_ID] = mockAs({
      actor: { getBounds: () => UNIT_BOUNDS },
    });
    const renderer = requireRenderWindow(useHybridViewerCore().genericRenderWindow).getRenderer();
    const resetCamera = vi.spyOn(renderer, "resetCamera");

    await useHybridViewerCamera().focusCameraOnObject(DATA_ID, [0]);

    expect(resetCamera).toHaveBeenCalledWith(BLOCK_SCENE_BOUNDS);
  });

  test("flipView looks from the other side, keeping the focal point, distance and view up", () => {
    setupViewer();
    const camera = mountCamera([1, 2, 3 + DISTANCE], CENTER, [0, 1, 0]);

    useHybridViewerCamera().flipView();

    expect(vectorGap(camera.getFocalPoint(), CENTER)).toBeCloseTo(0, PRECISION);

    const offset = cameraOffset(camera.getPosition(), CENTER);

    expect(vectorGap(offset, [0, 0, -DISTANCE])).toBeCloseTo(0, PRECISION);
    expect(vectorGap(camera.getViewUp(), [0, 1, 0])).toBeCloseTo(0, PRECISION);
  });

  test("flipView does nothing while the camera is moving", () => {
    setupViewer();
    const camera = mountCamera([1, 2, 3 + DISTANCE], CENTER, [0, 1, 0]);
    useHybridViewerCore().is_moving.value = true;

    useHybridViewerCamera().flipView();

    expect(camera.getPosition()).toStrictEqual([1, 2, 3 + DISTANCE]);
    expect(camera.getFocalPoint()).toStrictEqual(CENTER);
  });

  test("flipView twice returns to the start camera", () => {
    setupViewer();
    const start: Vector3 = [1, 2, 3 + DISTANCE];
    const viewUp: Vector3 = [0, 1, 0];
    const camera = mountCamera(start, CENTER, viewUp);

    useHybridViewerCamera().flipView();

    expect(useHybridViewerCore().is_moving.value).toBe(false);

    useHybridViewerCamera().flipView();

    expect(vectorGap(camera.getPosition(), start)).toBeCloseTo(0, PRECISION);
    expect(vectorGap(camera.getFocalPoint(), CENTER)).toBeCloseTo(0, PRECISION);
    expect(vectorGap(camera.getViewUp(), viewUp)).toBeCloseTo(0, PRECISION);
  });

  test("the hybrid viewer store exposes lookAt and flipView", () => {
    const store = useHybridViewerStore();

    expect(store.lookAt).toBeTypeOf("function");
    expect(store.flipView).toBeTypeOf("function");
  });
});
