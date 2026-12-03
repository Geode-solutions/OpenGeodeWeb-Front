// Third party imports
import { beforeEach, describe, expect, test } from "vitest";

// Local imports
import type { CameraOptions } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import { setupActivePinia } from "@ogw_tests/utils";
import { useCameraManagerStore } from "@ogw_front/stores/camera_manager";

const VIEW_ANGLE = 30;
const FAR_CLIPPING = 200;
const DISTANCE = 100;
const CAMERA_OPTIONS: CameraOptions = {
  focal_point: [0, 0, 0],
  view_up: [0, 1, 0],
  position: [1, 2, 3],
  view_angle: VIEW_ANGLE,
  clipping_range: [1, FAR_CLIPPING],
  distance: DISTANCE,
};

describe("camera manager store", () => {
  beforeEach(async () => {
    setupActivePinia();
    await useCameraManagerStore().reset();
  });

  test("the saved positions are exported and imported with the project", async () => {
    const cameraManagerStore = useCameraManagerStore();
    await cameraManagerStore.saveCameraPosition("front", CAMERA_OPTIONS);
    const snapshot = await cameraManagerStore.exportStores();
    await cameraManagerStore.reset();

    await cameraManagerStore.importStores(snapshot);

    expect(snapshot.positions).toHaveLength(1);
    await expect(cameraManagerStore.exportStores()).resolves.toStrictEqual(snapshot);
  });

  test("a project saved without positions forgets the previous ones", async () => {
    const cameraManagerStore = useCameraManagerStore();
    await cameraManagerStore.saveCameraPosition("front", CAMERA_OPTIONS);

    await cameraManagerStore.importStores(undefined);

    const { positions } = await cameraManagerStore.exportStores();

    expect(positions).toStrictEqual([]);
  });
});
