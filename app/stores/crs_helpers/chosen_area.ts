import type { CRS, GeographicArea } from "@geode/opengeodeweb-back/schema_types";
import type { ComputedRef, Ref } from "vue";
import type { BasemapBuildResponse } from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import type { CrsItem } from "@ogw_front/stores/data";
import type { CrsOrigin } from "./crs_origin.js";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { boxesExtent } from "@ogw_front/stores/basemap_helpers/extent";
import { covers } from "@ogw_front/utils/visible_map_area";
import { displayedBounds } from "@ogw_internal/stores/hybrid_viewer/displayed_bounds";
import { sameCrs } from "@ogw_front/utils/crs";
import { useAddedTopographiesStore } from "@ogw_front/stores/topography_helpers/added_topographies";

// The place chosen by the user to start a project from, before it has any georeferenced data
interface ChosenArea {
  area: GeographicArea;
  // The CRS `bounds` is in
  crs: CRS;
  bounds: BasemapBuildResponse["bounds"];
  // The CRS was not picked by the user
  automatic: boolean;
}

interface ChosenAreaState {
  chosenArea: Ref<ChosenArea | undefined>;
  // The data in the project CRS: the map lies under them
  georeferencedIds: ComputedRef<DataId[]>;
  // Those the map is built for: without the added topographies, unless there is nothing else
  areaIds: ComputedRef<DataId[]>;
  // The area the basemap shows, as long as it contains the data in the project CRS
  mapArea: ComputedRef<ChosenArea | undefined>;
  // The area a data without a CRS probably lies in: the chosen one, unless the project is elsewhere
  likelyArea: ComputedRef<ChosenArea | undefined>;
  // The project CRS only comes from the chosen area: neither the user nor a data set it
  isCrsProvisional: ComputedRef<boolean>;
  setChosenArea: (chosen: ChosenArea) => void;
}

// The project CRS only comes from the area: neither the user nor a data set it
function isProvisional(
  chosen: ChosenArea | undefined,
  projectCrs: CRS | undefined,
  crsItems: CrsItem[],
): boolean {
  return (
    chosen?.automatic === true &&
    sameCrs(chosen.crs, projectCrs) &&
    crsItems.every((item) => item.crs === undefined)
  );
}

interface SavedArea {
  projectCrs?: CRS;
  chosenArea?: ChosenArea;
}

// What an opened project takes. Without the basemap, the area has no use: the project opens as if no
// Place was chosen, without the automatic CRS that only came from it
function restoredArea(saved: SavedArea, basemap: boolean, crsItems: CrsItem[]): SavedArea {
  if (basemap) {
    return saved;
  }
  if (isProvisional(saved.chosenArea, saved.projectCrs, crsItems)) {
    return {};
  }
  return { projectCrs: saved.projectCrs };
}

function useChosenAreaState(
  crsItems: Ref<CrsItem[]>,
  projectCrs: Ref<CRS | undefined>,
  { setAutomaticCrs, setProjectCrs }: Pick<CrsOrigin, "setAutomaticCrs" | "setProjectCrs">,
): ChosenAreaState {
  const chosenArea = ref<ChosenArea | undefined>(undefined);

  // The bounds only make sense in the project CRS
  const areaInProject = computed(() => {
    const chosen = chosenArea.value;
    return sameCrs(chosen?.crs, projectCrs.value) ? chosen : undefined;
  });
  // Data without a CRS is still in local coordinates, and data in another CRS than the
  // Project would be misplaced: only the data in the project CRS are under the basemap
  const georeferencedIds = computed(() =>
    crsItems.value
      .filter((item) => sameCrs(item.crs, projectCrs.value))
      .map((item) => item.data_id),
  );
  const addedTopographies = useAddedTopographiesStore();
  const ordinaryIds = computed(() =>
    georeferencedIds.value.filter((id) => !addedTopographies.isAdded(id)),
  );
  const areaIds = computed(() =>
    ordinaryIds.value.length > 0 ? ordinaryIds.value : georeferencedIds.value,
  );
  const mapArea = computed(() => {
    const chosen = areaInProject.value;
    if (chosen === undefined) {
      return undefined;
    }
    // None while the data are not displayed yet: they may lie in the area
    const data = boxesExtent(displayedBounds(ordinaryIds.value));
    return data === undefined || covers(chosen.bounds, data.bounds) ? chosen : undefined;
  });
  const likelyArea = computed(() => {
    const georeferenced = crsItems.value.some((item) => item.crs !== undefined);
    return georeferenced ? mapArea.value : chosenArea.value;
  });
  const isCrsProvisional = computed(() =>
    isProvisional(chosenArea.value, projectCrs.value, crsItems.value),
  );

  function setChosenArea(chosen: ChosenArea): void {
    chosenArea.value = chosen;
    if (chosen.automatic) {
      setAutomaticCrs(chosen.crs);
    } else {
      setProjectCrs(chosen.crs);
    }
  }

  return {
    chosenArea,
    georeferencedIds,
    areaIds,
    mapArea,
    likelyArea,
    isCrsProvisional,
    setChosenArea,
  };
}

export type { GeographicArea } from "@geode/opengeodeweb-back/schema_types";
export type { ChosenArea };
export { restoredArea, useChosenAreaState };
