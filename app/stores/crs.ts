import { type ChosenArea, restoredArea, useChosenAreaState } from "./crs_helpers/chosen_area.js";
import { type CrsItem, useDataStore } from "@ogw_front/stores/data";
import type { Migrations, SnapshotVersion } from "@ogw_front/utils/project_file/types";
import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import { readBasemapOption } from "@ogw_front/utils/basemap_option";
import { useCrsOrigin } from "./crs_helpers/crs_origin.js";
import { useCrsRequests } from "./crs_helpers/requests.js";
import { useGeographicList } from "./crs_helpers/geographic_list.js";
import { useProjectCrsState } from "./crs_helpers/project_crs.js";

interface CrsSnapshot {
  projectCrs?: CRS;
  // Only in the projects started from a chosen place
  chosenArea?: ChosenArea;
}

// Session cache of the available CRS, the project CRS, and the channel the shared components use to ask the host app for a CRS edit
export const useCrsStore = defineStore("crs", () => {
  const snapshotVersion: SnapshotVersion = 1;
  // Version 1 is the first versioned one: a legacy state is read as is
  const migrations: Migrations = { 0: (state) => state };
  const appConfig = useAppConfig();
  const dataStore = useDataStore();
  const crsItems = computed<CrsItem[]>(() => dataStore.items);
  const { projectCrs, mismatchedCrs } = useProjectCrsState(crsItems);
  const { pickedCrs, setProjectCrs, setAutomaticCrs, isOnlyAutomatic, resetOrigins } =
    useCrsOrigin(projectCrs);
  const area = useChosenAreaState(crsItems, projectCrs, { setAutomaticCrs, setProjectCrs });
  const { chosenArea, likelyArea } = area;
  const { geographicList, fittingCrsList } = useGeographicList(likelyArea);
  // Edit and alignment requests, returned as they are
  const requests = useCrsRequests();

  // A new project: its data set the project CRS again
  function reset(): void {
    resetOrigins();
    projectCrs.value = undefined;
    chosenArea.value = undefined;
    requests.closeCrsAlign();
  }

  function exportStores(): CrsSnapshot {
    return {
      projectCrs: projectCrs.value,
      ...(chosenArea.value !== undefined && { chosenArea: chosenArea.value }),
    };
  }

  // Called once the project data is imported
  function importStores(snapshot: CrsSnapshot): void {
    const state = restoredArea(snapshot, readBasemapOption(appConfig), crsItems.value);
    chosenArea.value = state.chosenArea;
    resetOrigins(state.chosenArea);
    projectCrs.value = state.projectCrs;
  }

  return {
    crsItems,
    geographicList,
    fittingCrsList,
    projectCrs,
    mismatchedCrs,
    pickedCrs,
    setProjectCrs,
    isOnlyAutomatic,
    ...area,
    ...requests,
    reset,
    exportStores,
    importStores,
    snapshotVersion,
    migrations,
  };
});

export type { CrsSnapshot };
