import type { Coordinate, Ratio } from "@ogw_front/types/geometry";
import type { Count, Pixels } from "@ogw_front/types/ui";
import { cross, multiplyAccumulate, normalize, subtract } from "@kitware/vtk.js/Common/Core/Math";
import type { CameraOptions } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import type { Vector3 } from "@kitware/vtk.js/types";

interface MapBounds {
  x_min: Coordinate;
  y_min: Coordinate;
  x_max: Coordinate;
  y_max: Coordinate;
}

// An x, then a y
type MapPoint = [Coordinate, Coordinate];

// The heights a relief lies between
interface GroundHeights {
  lowest: Coordinate;
  highest: Coordinate;
}

// The ground size of one pixel, of the map or of the screen
type GroundResolution = number;

// A map built by the back: its area and its number of tile columns
interface MapGrid {
  bounds: MapBounds;
  columns: Count;
}

// What the screen shows of a map, and the ground size of one of its pixels
interface ViewedMap {
  area: MapBounds;
  wanted: GroundResolution;
}

type ViewCamera = Pick<
  CameraOptions,
  "position" | "focal_point" | "view_up" | "view_angle" | "distance"
>;

// About one tile level (x2): the map changes by steps, not at every small move
const DETAIL_RATIO = 1.5;
const MARGIN = 0.25;
const TILE_SIZE = 256;
const DEGREES = 180;
const HALF = 2;

function longestSide({ x_min, y_min, x_max, y_max }: MapBounds): number {
  return Math.max(x_max - x_min, y_max - y_min);
}

// The ground size of one pixel of the map
function mapResolution(grid: MapGrid): GroundResolution {
  return (grid.bounds.x_max - grid.bounds.x_min) / (grid.columns * TILE_SIZE);
}

// Where a corner ray meets the map plane, or, past the horizon, the base edge in its direction
function groundPoint(
  origin: Vector3,
  direction: Vector3,
  planeZ: Coordinate,
  reach: number,
): MapPoint {
  const distance = (planeZ - origin[2]) / direction[2];
  if (direction[2] < 0 && distance > 0) {
    return [origin[0] + direction[0] * distance, origin[1] + direction[1] * distance];
  }
  const flat = Math.hypot(direction[0], direction[1]) || 1;
  return [origin[0] + (direction[0] / flat) * reach, origin[1] + (direction[1] / flat) * reach];
}

// Where the rays of the 4 corners of the screen meet a plane
function cornerPoints(
  camera: ViewCamera,
  aspect: Ratio,
  planeZ: Coordinate,
  base: MapBounds,
): MapPoint[] {
  const forward = subtract(camera.focal_point, camera.position, [0, 0, 0]);
  normalize(forward);
  const right = cross(forward, camera.view_up, [0, 0, 0]);
  normalize(right);
  const upward = cross(right, forward, [0, 0, 0]);
  const halfHeight = Math.tan((camera.view_angle * Math.PI) / DEGREES / HALF);
  const halfWidth = halfHeight * aspect;
  const reach = Math.hypot(base.x_max - base.x_min, base.y_max - base.y_min);
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([column = 0, row = 0]) => {
    const direction = multiplyAccumulate(forward, right, column * halfWidth, [0, 0, 0]);
    multiplyAccumulate(direction, upward, row * halfHeight, direction);
    return groundPoint(camera.position, direction, planeZ, reach);
  });
}

// The part two areas share
function commonArea(one: MapBounds, other: MapBounds): MapBounds | undefined {
  const common = {
    x_min: Math.max(one.x_min, other.x_min),
    y_min: Math.max(one.y_min, other.y_min),
    x_max: Math.min(one.x_max, other.x_max),
    y_max: Math.min(one.y_max, other.y_max),
  };
  if (common.x_min >= common.x_max || common.y_min >= common.y_max) {
    return undefined;
  }
  return common;
}

// The part of the base around the points
function areaAround(points: readonly MapPoint[], base: MapBounds): MapBounds | undefined {
  const xValues = points.map((point) => point[0]);
  const yValues = points.map((point) => point[1]);
  const around = {
    x_min: Math.min(...xValues),
    y_min: Math.min(...yValues),
    x_max: Math.max(...xValues),
    y_max: Math.max(...yValues),
  };
  return commonArea(around, base);
}

// The part of the base map the screen shows
function visibleMapArea(
  camera: ViewCamera,
  aspect: Ratio,
  planeZ: Coordinate,
  base: MapBounds,
): MapBounds | undefined {
  return areaAround(cornerPoints(camera, aspect, planeZ, base), base);
}

// The part of a relief the screen shows at most: whatever the height of the ground there, it is in this area
function visibleGroundArea(
  camera: ViewCamera,
  aspect: Ratio,
  { lowest, highest }: GroundHeights,
  base: MapBounds,
): MapBounds | undefined {
  const [cameraX, cameraY, cameraZ] = camera.position;
  const points = cornerPoints(camera, aspect, lowest, base);
  if (highest < cameraZ) {
    points.push(...cornerPoints(camera, aspect, highest, base));
  } else {
    // Among the relief, what is seen starts at the camera
    points.push([cameraX, cameraY]);
  }
  return areaAround(points, base);
}

// The area and a quarter of its side more on each side, within the base
function withMargin(area: MapBounds, base: MapBounds): MapBounds {
  const marginX = (area.x_max - area.x_min) * MARGIN;
  const marginY = (area.y_max - area.y_min) * MARGIN;
  return {
    x_min: Math.max(base.x_min, area.x_min - marginX),
    y_min: Math.max(base.y_min, area.y_min - marginY),
    x_max: Math.min(base.x_max, area.x_max + marginX),
    y_max: Math.min(base.y_max, area.y_max + marginY),
  };
}

// With the same number of points, whether the area gives a clearly finer ground than the one shown
function isClearlySmaller(area: MapBounds, shown: MapBounds): boolean {
  return longestSide(shown) > DETAIL_RATIO * longestSide(area);
}

// The ground size of one screen pixel at the focal point
function screenPixelGroundSize(camera: ViewCamera, viewportHeight: Pixels): GroundResolution {
  return (
    (HALF * camera.distance * Math.tan((camera.view_angle * Math.PI) / DEGREES / HALF)) /
    viewportHeight
  );
}

// The same on a plane the camera looks down at, when it is nearer than the focal point
function groundPixelSize(
  camera: ViewCamera,
  viewportHeight: Pixels,
  planeZ: Coordinate,
): GroundResolution {
  const [_focalX, _focalY, focalZ] = camera.focal_point;
  const [_cameraX, _cameraY, cameraZ] = camera.position;
  const part = (cameraZ - planeZ) / (cameraZ - focalZ);
  const isNearer = part > 0 && part < 1;
  const distance = isNearer ? camera.distance * part : camera.distance;
  return screenPixelGroundSize({ ...camera, distance }, viewportHeight);
}

// Below this gain the detail would look the same as the base
function needsSharperMap(baseResolution: GroundResolution, wanted: GroundResolution): boolean {
  return baseResolution > DETAIL_RATIO * wanted;
}

// Whether the map area covers the whole visible area
function covers(area: MapBounds, visible: MapBounds): boolean {
  return (
    visible.x_min >= area.x_min &&
    visible.y_min >= area.y_min &&
    visible.x_max <= area.x_max &&
    visible.y_max <= area.y_max
  );
}

// A detail map stays while the view keeps within its area and its step of resolution
function stillSharp(detail: MapGrid, visible: MapBounds, wanted: GroundResolution): boolean {
  const resolution = mapResolution(detail);
  return (
    covers(detail.bounds, visible) &&
    resolution <= wanted * DETAIL_RATIO &&
    resolution >= wanted / DETAIL_RATIO
  );
}

// Whether a map asked for a view is the one another view would ask, within a step of resolution
function suitsToo(asked: ViewedMap, { area, wanted }: ViewedMap): boolean {
  return (
    covers(asked.area, area) &&
    !isClearlySmaller(area, asked.area) &&
    asked.wanted <= wanted * DETAIL_RATIO
  );
}

export type { GroundHeights, GroundResolution, MapBounds, MapGrid, ViewCamera, ViewedMap };
export {
  commonArea,
  covers,
  groundPixelSize,
  isClearlySmaller,
  mapResolution,
  needsSharperMap,
  screenPixelGroundSize,
  stillSharp,
  suitsToo,
  visibleGroundArea,
  visibleMapArea,
  withMargin,
};
