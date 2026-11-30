import type { CameraOptions } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import type { SceneId } from "./types";
import { isCameraOptions } from "@ogw_internal/stores/hybrid_viewer/camera";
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
      const target = useHybridViewerStore(targetId);
      if (target.zScale !== source.zScale) {
        await target.setZScaling(source.zScale, false);
      }
      if (options) {
        await target.setCameraOptions(options, false);
      }
    }),
  );
}

export { propagateToLinkedScenes };
