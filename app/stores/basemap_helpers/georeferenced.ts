import { type Extent, areaExtent, boxesExtent } from "./extent.js";
import type { ComputedRef } from "vue";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { entryBounds } from "@ogw_internal/stores/hybrid_viewer/parts";
import { sameCrs } from "@ogw_front/utils/crs";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";

// What changes with the project CRS, the georeferenced data or their extent
type GeoreferencedKey = string;

interface Georeferenced {
  // A map needs at least one data in the project CRS to lie under, or a chosen area to show
  available: ComputedRef<boolean>;
  georeferencedIds: () => DataId[];
  // The extent of the georeferenced data, else the one of the chosen area
  dataBounds: () => Extent | undefined;
  // Changes with the project CRS, the georeferenced data or their extent, and the chosen area
  dataKey: () => GeoreferencedKey;
}

// Data without a CRS is still in local coordinates, and data in another CRS than the
// Project would be misplaced: only the data in the project CRS are under the basemap
function useGeoreferenced(): Georeferenced {
  const crsStore = useCrsStore();
  const viewersStore = useViewersStore();

  function georeferencedIds(): DataId[] {
    return crsStore.crsItems
      .filter((item) => sameCrs(item.crs, crsStore.projectCrs))
      .map((item) => item.data_id);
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
    const georeferenced = new Set(georeferencedIds());
    return boxesExtent(
      // The viewers showing a data hold the same geometry: any of them gives its bounds
      viewersStore.viewers.flatMap((viewer) =>
        Object.entries(useHybridViewerStore(viewer.id).hybridDb)
          .filter(([id]) => georeferenced.has(id))
          .map(([, entry]) => entryBounds(entry)),
      ),
    );
  }

  function dataKey(): GeoreferencedKey {
    const crs = crsStore.projectCrs;
    const extentKey = JSON.stringify(dataBounds() ?? "none");
    return `${crs?.authority}:${crs?.code}|${georeferencedIds().join(",")}|${extentKey}`;
  }

  return { available, georeferencedIds, dataBounds, dataKey };
}

export { useGeoreferenced };
