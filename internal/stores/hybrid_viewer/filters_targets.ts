import type { Bounds } from "@kitware/vtk.js/types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { DataIdentified } from "@ogw_front/types/identifiers";
import type { FilterTargets } from "./filters_state";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { entrySceneBounds } from "./parts";
import { resolveActiveEntries } from "@ogw_front/utils/clipping_planes";
import { useDataStore } from "@ogw_front/stores/data";
import { useHybridDb } from "./hybrid_db";
import { viewerContentOf } from "@ogw_internal/stores/viewers/viewers_port";

type ShownItem = DataIdentified & { geode_object_type: GeodeObjectType };

interface FilterTargetIds {
  allIds: DataId[];
  targetIds: DataId[];
  untargetedIds: DataId[];
}

// A tool acts on the registered data its viewer shows, never on the data of another viewer
function shownItems(viewerId: ViewerId): ShownItem[] {
  const shown = viewerContentOf(viewerId);
  return useDataStore().registeredItems.filter((item) => shown.includes(item.data_id));
}

// The data the tool applies to, and the others, which keep its neutral value
function targetsOf(items: readonly ShownItem[], targets: Readonly<FilterTargets>): FilterTargetIds {
  const allIds = items.map((item) => item.data_id);
  let targetIds = allIds;
  if (!targets.targetAllVisible) {
    targetIds = targets.selectedDatasetIds.filter((dataId) => allIds.includes(dataId));
  }
  const untargetedIds = allIds.filter((dataId) => !targetIds.includes(dataId));
  return { allIds, targetIds, untargetedIds };
}

// The scene bounds of the data a tool targets in the viewer, else of every data the viewer draws
function targetedSceneBounds(
  viewerId: ViewerId,
  items: readonly ShownItem[],
  targets: Readonly<FilterTargets>,
): Bounds[] {
  return resolveActiveEntries(
    targets.targetAllVisible,
    items,
    targets.selectedDatasetIds,
    useHybridDb(viewerId),
  ).map((entry) => entrySceneBounds(entry));
}

export { shownItems, targetedSceneBounds, targetsOf };
export type { FilterTargetIds, ShownItem };
