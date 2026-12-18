import { type CrsItem, useDataStore } from "@ogw_front/stores/data";
import type { Migrations, SnapshotVersion } from "@ogw_front/utils/project_file/types";
import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import { useCrsRequests } from "./crs_helpers/requests.js";
import { useGeographicList } from "./crs_helpers/geographic_list.js";
import { useProjectCrsState } from "./crs_helpers/project_crs.js";

// Session cache of the available CRS, the project CRS, and the channel the shared components use to ask the host app for a CRS edit
export const useCrsStore = defineStore("crs", () => {
  const snapshotVersion: SnapshotVersion = 1;
  // Version 1 is the first versioned one: a legacy state is read as is
  const migrations: Migrations = { 0: (state) => state };
  const dataStore = useDataStore();
  const crsItems = computed<CrsItem[]>(() => dataStore.items);
  const { geographicList, fittingCrsList } = useGeographicList();
  const { projectCrs, mismatchedCrs, setProjectCrs } = useProjectCrsState(crsItems);
  // Edit and alignment requests, returned as they are
  const requests = useCrsRequests();

  // A new project: its data set the project CRS again
  function reset(): void {
    projectCrs.value = undefined;
    requests.closeCrsAlign();
  }

  function exportStores(): { projectCrs?: CRS } {
    return { projectCrs: projectCrs.value };
  }

  // Called once the project data is imported
  function importStores(snapshot: { projectCrs?: CRS }): void {
    projectCrs.value = snapshot.projectCrs;
  }

  return {
    crsItems,
    geographicList,
    fittingCrsList,
    projectCrs,
    mismatchedCrs,
    setProjectCrs,
    ...requests,
    reset,
    exportStores,
    importStores,
    snapshotVersion,
    migrations,
  };
});
