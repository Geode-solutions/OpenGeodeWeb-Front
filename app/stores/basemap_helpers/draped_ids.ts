import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { useTopographyStore } from "@ogw_front/stores/topography";

// The maps are draped on the georeferenced data, and on the online topography, which is no data
function useDrapedIds(georeferencedIds: () => DataId[]): () => DataId[] {
  const topographyStore = useTopographyStore();
  return () => [...georeferencedIds(), topographyStore.layerId].filter((id) => id !== undefined);
}

export { useDrapedIds };
