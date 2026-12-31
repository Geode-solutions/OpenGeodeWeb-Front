import type { Bounds } from "@kitware/vtk.js/types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { entryBounds } from "./parts";
import { openViewerIds } from "@ogw_internal/stores/viewers/viewers_port";
import { useHybridDb } from "./hybrid_db";

// The bounds of the data in every viewer showing them: a data not displayed has none. The viewers
// Showing a data hold the same geometry
function displayedBounds(dataIds: readonly DataId[]): Bounds[] {
  return openViewerIds().flatMap((viewerId) => {
    const hybridDb = useHybridDb(viewerId);
    return dataIds
      .map((dataId) => hybridDb[dataId])
      .filter((entry) => entry !== undefined)
      .map((entry) => entryBounds(entry));
  });
}

export { displayedBounds };
