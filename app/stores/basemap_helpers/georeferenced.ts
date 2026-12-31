import { type Extent, areaExtent, boxesExtent } from "./extent.js";
import type { ComputedRef } from "vue";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { displayedBounds } from "@ogw_internal/stores/hybrid_viewer/displayed_bounds";
import { useCrsStore } from "@ogw_front/stores/crs";

// What changes with the project CRS, the georeferenced data or their extent
type GeoreferencedKey = string;

interface Georeferenced {
  // A map needs at least one data in the project CRS to lie under, or a chosen area to show
  available: ComputedRef<boolean>;
  georeferencedIds: () => DataId[];
  // The extent of the chosen area while the map shows it, else the one of the georeferenced data
  dataBounds: () => Extent | undefined;
  // Changes with the project CRS and what the map is built for: the chosen area, else the
  // Georeferenced data or their extent
  dataKey: () => GeoreferencedKey;
}

function useGeoreferenced(): Georeferenced {
  const crsStore = useCrsStore();

  function georeferencedIds(): DataId[] {
    return crsStore.georeferencedIds;
  }

  const available = computed(
    () =>
      crsStore.projectCrs !== undefined &&
      (georeferencedIds().length > 0 || crsStore.mapArea !== undefined),
  );

  function dataBounds(): Extent | undefined {
    if (crsStore.mapArea !== undefined) {
      return areaExtent(crsStore.mapArea.bounds);
    }
    return boxesExtent(displayedBounds(georeferencedIds()));
  }

  function dataKey(): GeoreferencedKey {
    const crs = crsStore.projectCrs;
    const extentKey = JSON.stringify(dataBounds() ?? "none");
    // The data in the chosen area do not change its map
    const dataIds = georeferencedIds().join(",");
    const idsKey = crsStore.mapArea === undefined ? dataIds : "";
    return `${crs?.authority}:${crs?.code}|${idsKey}|${extentKey}`;
  }

  return { available, georeferencedIds, dataBounds, dataKey };
}

export { useGeoreferenced };
