import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useBasemapDetailStore } from "@ogw_front/stores/basemap_detail";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTopographyStore } from "@ogw_front/stores/topography";
import { viewKey } from "@ogw_front/stores/topography_helpers/ground_view";

// The online data follow the camera of the viewer
function useOnlineView(viewerId: ViewerId): void {
  // The sharper map of its visible area. It is disposed with the viewer
  useBasemapDetailStore(viewerId);
  const hybridViewerStore = useHybridViewerStore(viewerId);
  const topographyStore = useTopographyStore();
  watch(
    () => ({ view: viewKey(viewerId), isMoving: hybridViewerStore.is_moving }),
    (now, before) => {
      // The first camera of a viewer is no move
      if (
        before.view !== undefined &&
        (now.view !== before.view || now.isMoving !== before.isMoving)
      ) {
        topographyStore.cameraChanged(viewerId);
      }
    },
  );
}

export { useOnlineView };
