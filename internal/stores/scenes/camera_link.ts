import type { CameraOptions } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import type { SceneId } from "./types";
import { isCameraOptions } from "@ogw_internal/stores/hybrid_viewer/camera";
import { reportError } from "@ogw_internal/utils/error_feedback";
import { toRaw } from "vue";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The linked scenes take the z-scaling and the camera of the source scene, with propagate = false so that nothing
// Comes back
async function propagateToLinkedScenes(
  linkedSceneIds: readonly SceneId[],
  sourceId: SceneId,
): Promise<void> {
  const source = useHybridViewerStore(sourceId);
  // The camera options of a scene stay empty until its viewer has a camera
  let options: CameraOptions | undefined = undefined;
  if (isCameraOptions(source.camera_options)) {
    options = structuredClone(toRaw(source.camera_options));
  }
  await Promise.all(
    linkedSceneIds.map(async (targetId) => {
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
        reportError(`camera link from scene ${sourceId} to scene ${targetId}`, error);
      }
    }),
  );
}

// A scene closed during a move leaves the scenes that followed it live with their local camera only: their viewer
// Cameras take it, which brings their viewer images back
function followersToSync(sceneId: SceneId, linkedSceneIds: readonly SceneId[]): SceneId[] {
  if (!useHybridViewerStore(sceneId).is_moving) {
    return [];
  }
  return [...linkedSceneIds];
}

async function syncFollowers(followerIds: readonly SceneId[]): Promise<void> {
  await Promise.all(
    followerIds.map(async (followerId) => {
      try {
        await useHybridViewerStore(followerId).syncRemoteCameraAsync();
      } catch (error) {
        reportError(`camera sync of scene ${followerId}`, error);
      }
    }),
  );
}

export { followersToSync, propagateToLinkedScenes, syncFollowers };
