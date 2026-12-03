import { isCameraOptions, useHybridViewerCamera } from "./camera";
import type { CameraOptions } from "./vtk_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { loadViewersStore } from "@ogw_internal/stores/viewers/load_store";
import { toRaw } from "vue";
import { useHybridViewerFilterTools } from "./filters_apply";
import { useHybridViewerScene } from "./scene";

interface ShownViewer {
  view_id: string;
  content: DataId[];
}

// The view of the viewer in the viewer, and the data the viewer shows
async function shownViewer(viewerId: ViewerId): Promise<ShownViewer> {
  const viewersStore = await loadViewersStore();
  const viewer = viewersStore.viewers.find((record) => record.id === viewerId);
  if (!viewer) {
    throw new Error(`Unknown viewer: ${viewerId}`);
  }
  return { view_id: viewer.view_id, content: viewersStore.contents[viewerId] ?? [] };
}

// A duplicated viewer holds the camera of its source viewer before its viewer has a camera
function copiedCamera(viewerId: ViewerId): CameraOptions | undefined {
  const { camera_options } = useHybridViewerCamera(viewerId);
  if (!isCameraOptions(camera_options)) {
    return undefined;
  }
  return structuredClone(toRaw(camera_options));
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
  if (zScale.value !== 1) {
    await setZScaling(zScale.value, false);
  }
  await useHybridViewerFilterTools(viewerId).applyAllFiltersFromState();
  if (camera) {
    await useHybridViewerCamera(viewerId).setCameraOptions(camera, false);
  }
}

export { copiedCamera, restoreViewer, shownViewer };
