// Local imports
import type { CameraPositionId, CameraPositionName } from "@ogw_internal/database/types";
import type { Migrations, SnapshotVersion } from "@ogw_front/utils/project_file/types";
import type { CameraOptions } from "@ogw_internal/stores/hybrid_viewer/vtk_types.js";
import type { CameraPositionRecord } from "@ogw_internal/database/tables/camera_positions";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { cameraPositionsDb } from "@ogw_internal/database/accessors.js";
import { liveObservable } from "@ogw_front/utils/live_observable";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useObservable } from "@vueuse/rxjs";

// What a project saves of the camera manager: the camera positions the user saved
interface CameraManagerSnapshot {
  positions: CameraPositionRecord[];
}

// oxlint-disable-next-line max-lines-per-function
export const useCameraManagerStore = defineStore("cameraManager", () => {
  const snapshotVersion: SnapshotVersion = 1;
  // Version 1 is the first versioned one: a legacy state is read as is
  const migrations: Migrations = { 0: (state) => state };
  // Keyed by an auto-incremented number
  const cameraPositionsTable = cameraPositionsDb();

  function refAllCameraPositions(): Ref<CameraPositionRecord[]> {
    return useObservable(
      liveObservable(async () => {
        const positions = await cameraPositionsTable.toArray();
        return positions;
      }),
      { initialValue: [] as CameraPositionRecord[] },
    );
  }

  async function getCameraPosition(
    id: CameraPositionId,
  ): Promise<CameraPositionRecord | undefined> {
    const position = await cameraPositionsTable.get(id);
    return position;
  }

  async function saveCameraPosition(
    name: CameraPositionName,
    camera_options: CameraOptions,
  ): Promise<void> {
    await cameraPositionsTable.put({
      name,
      camera_options,
    });
  }

  // The position applies to the given viewer, and to the viewers linked to its camera
  async function restoreCameraPosition(viewerId: ViewerId, id: CameraPositionId): Promise<void> {
    const position = await cameraPositionsTable.get(id);
    if (position) {
      await useHybridViewerStore(viewerId).setCameraOptions(position.camera_options);
    }
  }

  async function deleteCameraPosition(id: CameraPositionId): Promise<void> {
    await cameraPositionsTable.delete(id);
  }

  async function renameCameraPosition(
    id: CameraPositionId,
    newName: CameraPositionName,
  ): Promise<void> {
    await cameraPositionsTable.update(id, { name: newName });
  }

  async function exportStores(): Promise<CameraManagerSnapshot> {
    return { positions: await cameraPositionsTable.toArray() };
  }

  // A project saved before the camera positions were has none: the positions of the previous project are forgotten
  async function importStores(snapshot: CameraManagerSnapshot | undefined): Promise<void> {
    await cameraPositionsTable.clear();
    await cameraPositionsTable.bulkPut(snapshot?.positions ?? []);
  }

  async function reset(): Promise<void> {
    await cameraPositionsTable.clear();
  }

  return {
    refAllCameraPositions,
    getCameraPosition,
    saveCameraPosition,
    restoreCameraPosition,
    deleteCameraPosition,
    renameCameraPosition,
    exportStores,
    importStores,
    snapshotVersion,
    migrations,
    reset,
  };
});

export type { CameraManagerSnapshot };
