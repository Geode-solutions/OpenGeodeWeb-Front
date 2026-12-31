import { type HybridViewerScene, useHybridViewerScene } from "./scene";
import { frameScene, mapBoundsToFrame } from "./camera_orientation";
import { isCameraOptions, useHybridViewerCamera } from "./camera";
import { released, useHybridViewerCore } from "./core";
import { viewerContentOf, viewerRecordOf } from "@ogw_internal/stores/viewers/viewers_port";
import type { CameraOptions } from "./vtk_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { isDetailPending } from "./detail";
import { reportError } from "@ogw_internal/utils/error_feedback";
import { toRaw } from "vue";
import { useContentHold } from "./content_hold";
import { useHybridViewerFilterTools } from "./filters_apply";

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
function joinPendingRefines(scene: HybridViewerScene, content: readonly DataId[]): void {
  for (const dataId of content) {
    if (isDetailPending(dataId)) {
      // The copy does not wait for the detail
      void (async (): Promise<void> => {
        try {
          await scene.trackRefine(async () => {
            await scene.refineItem(dataId);
          });
        } catch {
          // A failed detail leaves the bounding box shown; the back store reports the error
        }
      })();
    }
  }
}

// A duplicated viewer shows the content, the z-scaling, the tools and the camera copied from its source viewer.
// The stores are taken once and each step checks the viewer: one closed meanwhile is neither asked anything nor
// Brought back. A failed step is reported, and the viewer still gets the others
async function restoreViewer(
  viewerId: ViewerId,
  content: readonly DataId[],
  camera: CameraOptions | undefined,
): Promise<void> {
  const { genericRenderWindow } = useHybridViewerCore(viewerId);
  const renderWindow = genericRenderWindow.value;
  const scene = useHybridViewerScene(viewerId);
  const { applyAllFiltersFromState } = useHybridViewerFilterTools(viewerId);
  const { setCameraOptions, syncRemoteCameraAsync } = useHybridViewerCamera(viewerId);
  const { untilReleased } = useContentHold(viewerId);
  const steps: (() => Promise<void>)[] = [
    async (): Promise<void> => {
      await Promise.all(
        content.map(async (dataId) => {
          await scene.addItem(dataId);
        }),
      );
    },
    async (): Promise<void> => {
      joinPendingRefines(scene, content);
      if (scene.zScale.value !== 1) {
        await scene.setZScaling(scene.zScale.value, false);
      }
    },
    untilReleased,
    applyAllFiltersFromState,
    async (): Promise<void> => {
      if (camera) {
        await setCameraOptions(camera, false);
      } else if (renderWindow && mapBoundsToFrame(viewerId)) {
        // The viewer already looks at the map of the chosen area: the local camera joins it
        frameScene(viewerId, renderWindow.getRenderer());
        await syncRemoteCameraAsync(false);
      }
    },
  ];
  for (const step of steps) {
    if (released(genericRenderWindow, renderWindow)) {
      return;
    }
    try {
      // oxlint-disable-next-line no-await-in-loop -- each step builds on the previous one
      await step();
    } catch (error) {
      if (!released(genericRenderWindow, renderWindow)) {
        reportError(`restore of ${viewerId}`, error);
      }
    }
  }
}

export { copiedCamera, restoreViewer, shownViewer };
