import {
  type MapBounds,
  covers,
  isClearlySmaller,
  visibleGroundArea,
  withMargin,
} from "@ogw_front/utils/visible_map_area";
import { viewCamera, viewportSize } from "@ogw_front/stores/basemap_helpers/viewport";
import type { TopographyLayer } from "./types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { isCameraOptions } from "@ogw_internal/stores/hybrid_viewer/camera";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// What a viewer looks at: the same for two views that show the same ground
type ViewKey = string;

// Undefined until the viewer has a camera
function viewKey(viewerId: ViewerId): ViewKey | undefined {
  const { camera_options, zScale } = useHybridViewerStore(viewerId);
  if (!isCameraOptions(camera_options)) {
    return undefined;
  }
  const { position, focal_point, view_up, view_angle } = camera_options;
  return JSON.stringify([position, focal_point, view_up, view_angle, zScale]);
}

// The part of the project area the viewer shows, on the relief of the layer
function visibleGround(
  viewerId: ViewerId,
  { heights, project }: TopographyLayer,
): MapBounds | undefined {
  const size = viewportSize(viewerId);
  if (heights === undefined || size === undefined || viewKey(viewerId) === undefined) {
    return undefined;
  }
  const { zScale } = useHybridViewerStore(viewerId);
  return visibleGroundArea(
    viewCamera(viewerId),
    size[0] / size[1],
    { lowest: heights.lowest * zScale, highest: heights.highest * zScale },
    project.bounds,
  );
}

function coveredBy({ area, project }: TopographyLayer): MapBounds {
  return area ?? project.bounds;
}

// What the view needs of a new surface
interface NeededGround {
  // None for the whole project area
  area: MapBounds | undefined;
  // The layer covers the view: the new one is only finer
  isOnlyFiner: boolean;
}

// Undefined when the layer is right for the view. It changes by steps, not at every small move
function neededGround(layer: TopographyLayer, visible: MapBounds): NeededGround | undefined {
  const area = withMargin(visible, layer.project.bounds);
  const shown = coveredBy(layer);
  const isOnlyFiner = covers(shown, visible);
  if (isOnlyFiner && !isClearlySmaller(area, shown)) {
    return undefined;
  }
  if (covers(area, layer.project.bounds)) {
    return { area: undefined, isOnlyFiner };
  }
  return { area, isOnlyFiner };
}

export { coveredBy, neededGround, viewKey, visibleGround };
export type { ViewKey };
