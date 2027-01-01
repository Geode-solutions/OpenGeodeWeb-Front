import { type GroundHeights, type MapBounds, covers } from "@ogw_front/utils/visible_map_area";
import type { ProjectGround, Relief, TopographyLayer, TopographyRequest } from "./types.js";
import type { RunningRequest, SurfaceToAsk } from "./running_requests.js";
import { sharedPolydata } from "@ogw_internal/stores/hybrid_viewer/polydata_cache";

type Surface = TopographyLayer["surface"];
type GroundToAsk = Pick<SurfaceToAsk, "area" | "asked" | "whole">;

// Over this share without height, the ground there may be higher or lower than the surface
const MISSING_OF_A_KNOWN_RELIEF = 0.01;

// From the light file the viewers draw first. None for a surface without it
function heightsOf({
  id,
  binary_light_viewable: lightViewable,
}: Surface): GroundHeights | undefined {
  if (lightViewable === undefined || lightViewable === "") {
    return undefined;
  }
  const [_xMin, _xMax, _yMin, _yMax, lowest, highest] = sharedPolydata(
    id,
    lightViewable,
  ).getBounds();
  return { lowest, highest };
}

function allHeights(
  one: GroundHeights | undefined,
  other: GroundHeights | undefined,
): GroundHeights | undefined {
  if (one === undefined || other === undefined) {
    return one ?? other;
  }
  return {
    lowest: Math.min(one.lowest, other.lowest),
    highest: Math.max(one.highest, other.highest),
  };
}

// The one of the surface inside the former ones around it, which stay true
function reliefsOf(
  area: MapBounds,
  heights: GroundHeights | undefined,
  missing: Surface["missing"],
  former: readonly Relief[],
): readonly Relief[] {
  const around = former.filter((relief) => covers(relief.area, area) && !covers(area, relief.area));
  if (heights === undefined || missing > MISSING_OF_A_KNOWN_RELIEF) {
    return around;
  }
  return [...around, { area, heights }];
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

function isSameProject(whole: TopographyRequest, layer: TopographyLayer | undefined): boolean {
  return layer?.project.key === projectKeyOf(whole);
}

// The part the layer covers, or the whole once the project area is another one
function sameGroundToAsk(
  whole: TopographyRequest,
  layer: TopographyLayer | undefined,
): GroundToAsk {
  return groundToAsk(whole, isSameProject(whole, layer) ? layer?.area : undefined);
}

// The area of the project, which never depends on the ground found there: a part is in the area the whole was asked for
function projectOf(
  { whole, area }: RunningRequest,
  surface: Surface,
  former: ProjectGround | undefined,
): ProjectGround {
  const key = projectKeyOf(whole);
  const heights = heightsOf(surface);
  if (area === undefined) {
    return { key, bounds: surface.asked_bounds, heights: allHeights(heights, former?.heights) };
  }
  return {
    key,
    bounds: former?.bounds ?? whole.bounds,
    heights: allHeights(heights, former?.heights),
  };
}

// The layer a request gives, after the one shown before it
function layerOf(
  request: RunningRequest,
  surface: Surface,
  before: TopographyLayer | undefined,
): TopographyLayer {
  const { key, whole, area } = request;
  // Nothing is known of another project area
  const former = [before].find((layer) => layer?.project.key === projectKeyOf(whole));
  const project = projectOf(request, surface, former?.project);
  const ground = area ?? project.bounds;
  return {
    key,
    surface,
    area,
    project,
    reliefs: reliefsOf(ground, heightsOf(surface), surface.missing, former?.reliefs ?? []),
  };
}

export { groundToAsk, isSameProject, layerOf, sameGroundToAsk };
