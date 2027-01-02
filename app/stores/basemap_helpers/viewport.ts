import type { Pixels } from "@ogw_front/types/ui";
import type { ViewCamera } from "@ogw_front/utils/visible_map_area";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { isCameraOptions } from "@ogw_internal/stores/hybrid_viewer/camera";
import { requireOpenGLRenderWindow } from "@ogw_internal/stores/hybrid_viewer/core";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The size of the viewport in pixels: its width, then its height
type ViewportSize = readonly [Pixels, Pixels];

// Undefined while the viewer is not shown
function viewportSize(viewerId: ViewerId): ViewportSize | undefined {
  const { genericRenderWindow } = useHybridViewerStore(viewerId);
  if (genericRenderWindow.value === undefined) {
    return undefined;
  }
  const [width, height] = requireOpenGLRenderWindow(genericRenderWindow).getSize();
  if (width === 0 || height === 0) {
    return undefined;
  }
  return [width, height];
}

// Undefined until the viewer has a camera
function viewCamera(viewerId: ViewerId): ViewCamera | undefined {
  const { camera_options } = useHybridViewerStore(viewerId);
  return isCameraOptions(camera_options) ? camera_options : undefined;
}

export type { ViewportSize };
export { viewCamera, viewportSize };
