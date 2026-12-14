import { isCameraOptions, useHybridViewerCamera } from "./camera";
import { viewerContentOf, viewerRecordOf } from "@ogw_internal/stores/viewers/viewers_port";
import type { CameraOptions } from "./vtk_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { isDetailPending } from "./detail";
import { toRaw } from "vue";
import { useHybridViewerFilterTools } from "./filters_apply";
import { useHybridViewerScene } from "./scene";

interface ShownViewer {
  view_id: string;
  content: DataId[];
}

// The view of the viewer in the viewer, and the data the viewer shows
function shownViewer(viewerId: ViewerId): ShownViewer {
  const viewer = viewerRecordOf(viewerId);
  if (!viewer) {
    throw new Error(`Unknown viewer: ${viewerId}`);
  }
  return { view_id: viewer.view_id, content: [...viewerContentOf(viewerId)] };
}

// A duplicated viewer holds the camera of its source viewer before its viewer has a camera
function copiedCamera(viewerId: ViewerId): CameraOptions | undefined {
  const { camera_options } = useHybridViewerCamera(viewerId);
  if (!isCameraOptions(camera_options)) {
    return undefined;
  }
  return structuredClone(toRaw(camera_options));
}

// A detail still on its way, asked by the source viewer, replaces the bounding box in the copy too
function joinPendingRefines(viewerId: ViewerId, content: readonly DataId[]): void {
  const { refineItem, trackRefine } = useHybridViewerScene(viewerId);
  for (const dataId of content) {
    if (isDetailPending(dataId)) {
      // The copy does not wait for the detail
      void (async (): Promise<void> => {
        try {
          await trackRefine(async () => {
            await refineItem(dataId);
          });
        } catch {
          // A failed detail leaves the bounding box shown; the back store reports the error
        }
      })();
    }
  }
}

// A duplicated viewer shows the content, the z-scaling, the tools and the camera copied from its source viewer
async function restoreViewer(
  viewerId: ViewerId,
  content: readonly DataId[],
  camera: CameraOptions | undefined,
): Promise<void> {
  const { addItem, setZScaling, zScale } = useHybridViewerScene(viewerId);
  await Promise.all(
    content.map(async (dataId) => {
      await addItem(dataId);
    }),
  );
  joinPendingRefines(viewerId, content);
  if (zScale.value !== 1) {
    await setZScaling(zScale.value, false);
  }
  await useHybridViewerFilterTools(viewerId).applyAllFiltersFromState();
  if (camera) {
    await useHybridViewerCamera(viewerId).setCameraOptions(camera, false);
  }
}

export { copiedCamera, restoreViewer, shownViewer };
