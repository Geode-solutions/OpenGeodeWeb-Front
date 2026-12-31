import type { CRS, GeographicArea } from "@geode/opengeodeweb-back/schema_types";
import type { ComputedRef, Ref } from "vue";
import type { BasemapBuildResponse } from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import type { CrsItem } from "@ogw_front/stores/data";
import type { CrsOrigin } from "./crs_origin.js";
import { sameCrs } from "@ogw_front/utils/crs";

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
  // The area the basemap shows: a data in the project CRS replaces it
  mapArea: ComputedRef<ChosenArea | undefined>;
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
  const mapArea = computed(() => {
    const georeferenced = crsItems.value.some((item) => sameCrs(item.crs, projectCrs.value));
    return georeferenced ? undefined : areaInProject.value;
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

  return { chosenArea, mapArea, isCrsProvisional, setChosenArea };
}

export type { GeographicArea } from "@geode/opengeodeweb-back/schema_types";
export type { ChosenArea };
export { restoredArea, useChosenAreaState };
