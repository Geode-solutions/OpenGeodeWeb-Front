import type { GroundHeights, MapBounds } from "@ogw_front/utils/visible_map_area";
import type { ProjectGround, TopographyLayer, TopographyRequest } from "./types.js";
import type { RunningRequest, SurfaceToAsk } from "./running_requests.js";
import { sharedPolydata } from "@ogw_internal/stores/hybrid_viewer/polydata_cache";

type Surface = TopographyLayer["surface"];
type GroundToAsk = Pick<SurfaceToAsk, "area" | "asked" | "whole">;

// The box of a surface, from the light file the viewers draw first. None for a surface without it
function boxOf({
  id,
  binary_light_viewable: lightViewable,
}: Surface): { bounds: MapBounds; heights: GroundHeights } | undefined {
  if (lightViewable === undefined || lightViewable === "") {
    return undefined;
  }
  const [x_min, x_max, y_min, y_max, lowest, highest] = sharedPolydata(
    id,
    lightViewable,
  ).getBounds();
  return { bounds: { x_min, y_min, x_max, y_max }, heights: { lowest, highest } };
}

// The same whatever the number of points
function projectKeyOf({ max_side: _maxSide, ...place }: TopographyRequest): string {
  return JSON.stringify(place);
}

// A part of the project area, or the whole of it
function groundToAsk(whole: TopographyRequest, area: MapBounds | undefined): GroundToAsk {
  if (area === undefined) {
    return { asked: whole, whole, area };
  }
  return { asked: { ...whole, bounds: area, margin: false }, whole, area };
}

// The part the layer covers, or the whole once the project area is another one
function sameGroundToAsk(
  whole: TopographyRequest,
  layer: TopographyLayer | undefined,
): GroundToAsk {
  if (layer?.project.key === projectKeyOf(whole)) {
    return groundToAsk(whole, layer.area);
  }
  return groundToAsk(whole, undefined);
}

// The layer a request gives. A part belongs to the project area of the layer before it
function layerOf(
  { key, whole, area }: RunningRequest,
  surface: Surface,
  formerProject: ProjectGround | undefined,
): TopographyLayer {
  const box = boxOf(surface);
  let project = { key: projectKeyOf(whole), bounds: box?.bounds ?? whole.bounds };
  if (area !== undefined && formerProject !== undefined) {
    project = formerProject;
  }
  return {
    key,
    surface,
    area,
    heights: box?.heights,
    project,
  };
}

export { groundToAsk, layerOf, sameGroundToAsk };
