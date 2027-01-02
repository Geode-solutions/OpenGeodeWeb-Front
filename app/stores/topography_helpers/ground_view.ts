import {
  type GroundHeights,
  type MapBounds,
  commonArea,
  covers,
  isClearlySmaller,
  visibleGroundArea,
  withMargin,
} from "@ogw_front/utils/visible_map_area";
import { viewCamera, viewportSize } from "@ogw_front/stores/basemap_helpers/viewport";
import type { Coordinate } from "@ogw_front/types/geometry";
import type { TopographyLayer } from "./types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// What a viewer looks at: the same for two views that show the same ground
type ViewKey = string;

// Undefined until the viewer has a camera
function viewKey(viewerId: ViewerId): ViewKey | undefined {
  const camera = viewCamera(viewerId);
  if (camera === undefined) {
    return undefined;
  }
  const { zScale } = useHybridViewerStore(viewerId);
  const { position, focal_point, view_up, view_angle } = camera;
  return JSON.stringify([position, focal_point, view_up, view_angle, zScale]);
}

// The same with the shape of the viewer, which shows more ground when it is wider
function shownKey(viewerId: ViewerId): ViewKey | undefined {
  const view = viewKey(viewerId);
  const size = viewportSize(viewerId);
  if (view === undefined || size === undefined) {
    return undefined;
  }
  return JSON.stringify([view, size[0] / size[1]]);
}

// The part of the project area the viewer shows. Found with all the heights of the project, then only made smaller by
// The ones of the reliefs around it: a new surface never makes it larger again, unless it is out of the heights known.
// The bounds may be larger: the maps go on around the project, and on the data, which may be above the ground
function visibleGround(
  viewerId: ViewerId,
  { reliefs, project }: TopographyLayer,
  bounds: MapBounds = project.bounds,
  topOfTheData: Coordinate = -Infinity,
): MapBounds | undefined {
  const size = viewportSize(viewerId);
  const camera = viewCamera(viewerId);
  if (project.heights === undefined || size === undefined || camera === undefined) {
    return undefined;
  }
  const { zScale } = useHybridViewerStore(viewerId);
  const aspect = size[0] / size[1];
  function scaled({ lowest, highest }: GroundHeights): GroundHeights {
    return { lowest: lowest * zScale, highest: Math.max(highest, topOfTheData) * zScale };
  }
  let visible = visibleGroundArea(camera, aspect, scaled(project.heights), bounds);
  for (const { area, heights } of reliefs) {
    if (visible !== undefined && covers(area, visible)) {
      const seen = visibleGroundArea(camera, aspect, scaled(heights), bounds);
      visible = seen && commonArea(visible, seen);
    }
  }
  return visible;
}

// The heights of the smallest relief known around what is seen
function heightsAround(
  { reliefs, project }: TopographyLayer,
  visible: MapBounds,
): GroundHeights | undefined {
  return reliefs.findLast(({ area }) => covers(area, visible))?.heights ?? project.heights;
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

export { heightsAround, neededGround, shownKey, viewKey, visibleGround };
export type { ViewKey };
