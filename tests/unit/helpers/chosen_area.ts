import type { ChosenArea } from "@ogw_front/stores/crs_helpers/chosen_area";
import { UTM } from "@ogw_tests/unit/helpers/crs";

const AREA = { west: 2, south: 48, east: 3, north: 49 };
const BOUNDS = { x_min: 425_000, y_min: 5_316_000, x_max: 500_000, y_max: 5_428_000 };
const LAMBERT_BOUNDS = { x_min: 625_000, y_min: 6_766_000, x_max: 700_000, y_max: 6_878_000 };

// The answer of the back for the area, in the UTM zone it picks
function chosenArea(automatic = true): ChosenArea {
  return { area: AREA, crs: UTM, bounds: BOUNDS, automatic };
}

export { AREA, BOUNDS, LAMBERT_BOUNDS, chosenArea };
