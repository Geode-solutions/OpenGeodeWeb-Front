import type { ChosenArea } from "@ogw_front/stores/crs_helpers/chosen_area";
import type { CrsItem } from "@ogw_front/stores/data";
import { UTM } from "@ogw_tests/unit/helpers/crs";
import { entryWithBounds } from "@ogw_tests/unit/helpers/hybrid_parts";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { useHybridDb } from "@ogw_internal/stores/hybrid_viewer/hybrid_db";
import { useViewersStore } from "@ogw_front/stores/viewers";

const AREA = { west: 2, south: 48, east: 3, north: 49 };
const BOUNDS = { x_min: 425_000, y_min: 5_316_000, x_max: 500_000, y_max: 5_428_000 };
const LAMBERT_BOUNDS = { x_min: 625_000, y_min: 6_766_000, x_max: 700_000, y_max: 6_878_000 };

// The answer of the back for the area, in the UTM zone it picks
function chosenArea(automatic = true): ChosenArea {
  return { area: AREA, crs: UTM, bounds: BOUNDS, automatic };
}

const POINT_ID = "point";
const INSIDE = { x: 450_000, y: 5_400_000 };
const OUTSIDE = { x: 600_000, y: 5_400_000 };

// The only data of the project: a point shown in viewer 1
function showPoint({ x, y }: { x: number; y: number }, crs: CrsItem["crs"] = UTM): void {
  useViewersStore().$patch({
    viewers: [{ id: "viewer_1", name: "Viewer 1", view_id: "view_1" }],
  });
  const hybridDb = useHybridDb("viewer_1");
  for (const dataId of Object.keys(hybridDb)) {
    Reflect.deleteProperty(hybridDb, dataId);
  }
  hybridDb[POINT_ID] = entryWithBounds([x, x, y, y, 0, 0]);
  setDataItems([{ data_id: POINT_ID, created_at: "1", crs }]);
}

export { AREA, BOUNDS, INSIDE, LAMBERT_BOUNDS, OUTSIDE, POINT_ID, chosenArea, showPoint };
