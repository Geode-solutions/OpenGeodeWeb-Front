import { type Extent, boxesExtent } from "./extent.js";
import type { ComputedRef } from "vue";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { sameCrs } from "@ogw_front/utils/crs";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useScenesStore } from "@ogw_front/stores/scenes";

// What changes with the project CRS, the georeferenced data or their extent
type GeoreferencedKey = string;

interface Georeferenced {
  // A map needs at least one data in the project CRS to lie under
  available: ComputedRef<boolean>;
  georeferencedIds: () => DataId[];
  dataBounds: () => Extent | undefined;
  // Changes with the project CRS, the georeferenced data or their extent
  dataKey: () => GeoreferencedKey;
}

// Data without a CRS is still in local coordinates, and data in another CRS than the
// Project would be misplaced: only the data in the project CRS are under the basemap
function useGeoreferenced(): Georeferenced {
  const crsStore = useCrsStore();
  const scenesStore = useScenesStore();

  function georeferencedIds(): DataId[] {
    return crsStore.crsItems
      .filter((item) => sameCrs(item.crs, crsStore.projectCrs))
      .map((item) => item.data_id);
  }

  const available = computed(
    () => crsStore.projectCrs !== undefined && georeferencedIds().length > 0,
  );

  function dataBounds(): Extent | undefined {
    const georeferenced = new Set(georeferencedIds());
    return boxesExtent(
      // The scenes showing a data hold the same geometry: any of them gives its bounds
      scenesStore.scenes.flatMap((scene) =>
        Object.entries(useHybridViewerStore(scene.id).hybridDb)
          .filter(([id]) => georeferenced.has(id))
          .map(([, entry]) => entry.polydata.getBounds()),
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
