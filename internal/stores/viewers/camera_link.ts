import type { CameraOptions } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import type { ViewerId } from "./types";
import { isCameraOptions } from "@ogw_internal/stores/hybrid_viewer/camera";
import { reportError } from "@ogw_internal/utils/error_feedback";
import { toRaw } from "vue";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The linked viewers take the z-scaling and the camera of the source viewer, with propagate = false so that nothing
// Comes back
async function propagateToLinkedViewers(
  linkedViewerIds: readonly ViewerId[],
  sourceId: ViewerId,
): Promise<void> {
  const source = useHybridViewerStore(sourceId);
  // The camera options of a viewer stay empty until its viewer has a camera
  let options: CameraOptions | undefined = undefined;
  if (isCameraOptions(source.camera_options)) {
    options = structuredClone(toRaw(source.camera_options));
  }
  await Promise.all(
    linkedViewerIds.map(async (targetId) => {
      try {
        const target = useHybridViewerStore(targetId);
        if (target.zScale !== source.zScale) {
          await target.setZScaling(source.zScale, false);
        }
        if (options) {
          await target.setCameraOptions(options, false);
        }
      } catch (error) {
        // One failing target must not hide the error nor stop the others
        reportError(`camera link from viewer ${sourceId} to viewer ${targetId}`, error);
      }
    }),
  );
}

// A viewer closed during a move leaves the viewers that followed it live with their local camera only: their viewer
// Cameras take it, which brings their viewer images back
function followersToSync(viewerId: ViewerId, linkedViewerIds: readonly ViewerId[]): ViewerId[] {
  if (!useHybridViewerStore(viewerId).is_moving) {
    return [];
  }
  return [...linkedViewerIds];
}

async function syncFollowers(followerIds: readonly ViewerId[]): Promise<void> {
  await Promise.all(
    followerIds.map(async (followerId) => {
      try {
        await useHybridViewerStore(followerId).syncRemoteCameraAsync();
      } catch (error) {
        reportError(`camera sync of viewer ${followerId}`, error);
      }
    }),
  );
}

export { followersToSync, propagateToLinkedViewers, syncFollowers };
