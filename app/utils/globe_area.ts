import type { GeographicArea } from "@ogw_front/stores/crs_helpers/chosen_area";

const FULL_TURN = 360;
const HALF_TURN = 180;

// From -180, included, to 180
function wrapLongitude(longitude: number): number {
  return ((((longitude + HALF_TURN) % FULL_TURN) + FULL_TURN) % FULL_TURN) - HALF_TURN;
}

// The area of a view of the globe, whose longitudes go on past 180 degrees, turn after turn. Its west
// Is greater than its east across the antimeridian
function viewArea({ west, south, east, north }: GeographicArea): GeographicArea {
  if (east - west >= FULL_TURN) {
    return { west: -HALF_TURN, south, east: HALF_TURN, north };
  }
  // A view that ends on the antimeridian does not cross it
  return { west: wrapLongitude(west), south, east: -wrapLongitude(-east), north };
}

// The longest side of an area, in degrees
function areaSpan({ west, south, east, north }: GeographicArea): number {
  let width = east - west;
  if (width < 0) {
    width += FULL_TURN;
  }
  return Math.max(width, north - south);
}

export { areaSpan, viewArea };
