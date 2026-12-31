import type { ViewerId } from "@ogw_front/stores/viewers";
import { isSceneOnMap } from "@ogw_internal/stores/hybrid_viewer/camera_orientation";
import { useHybridDb } from "@ogw_internal/stores/hybrid_viewer/hybrid_db";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

function isEmptyScene(viewerId: ViewerId): boolean {
  return Object.keys(useHybridDb(viewerId)).length === 0;
}

// Once data landed in viewers that were empty: frames them, unless they lie on the map of the chosen area
function frameFirstData(viewerId: ViewerId): void {
  if (!isEmptyScene(viewerId) && !isSceneOnMap(viewerId)) {
    useHybridViewerStore(viewerId).resetCamera();
  }
}

// The viewer frames the first thing it shows, when the map is hidden or not built yet. The app kept its
// Camera on the map of the chosen area: the viewer takes it back
function shareCameraOnMap(viewerIds: readonly ViewerId[]): void {
  for (const viewerId of viewerIds) {
    if (isSceneOnMap(viewerId)) {
      useHybridViewerStore(viewerId).syncRemoteCamera();
    }
  }
}

export { frameFirstData, isEmptyScene, shareCameraOnMap };
