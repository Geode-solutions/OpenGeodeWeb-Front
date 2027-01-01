import type { Pixels } from "@ogw_front/types/ui";
import type { ViewCamera } from "@ogw_front/utils/visible_map_area";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

interface RenderWindowLike {
  getApiSpecificRenderWindow: () => { getSize: () => [number, number] };
}
// The size of the viewport in pixels: its width, then its height
type ViewportSize = readonly [Pixels, Pixels];

// Undefined while the viewer is not shown
function viewportSize(viewerId: ViewerId): ViewportSize | undefined {
  // The store holds the render window in a holder: the vtk.js typing of its API is partial
  // oxlint-disable-next-line no-unsafe-type-assertion -- vtk.js render window API boundary
  const renderWindow = useHybridViewerStore(viewerId).genericRenderWindow.value as unknown as
    | RenderWindowLike
    | undefined;
  const size = renderWindow?.getApiSpecificRenderWindow().getSize();
  if (size === undefined || size[0] === 0 || size[1] === 0) {
    return undefined;
  }
  return size;
}

function viewCamera(viewerId: ViewerId): ViewCamera {
  // oxlint-disable-next-line no-unsafe-type-assertion -- camera_options carries the vtk.js camera fields
  return useHybridViewerStore(viewerId).camera_options as unknown as ViewCamera;
}

export type { ViewportSize };
export { viewCamera, viewportSize };
