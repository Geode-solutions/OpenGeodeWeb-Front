import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { DataIdentified } from "@ogw_front/types/identifiers";
import type { FilterTargets } from "./filters_state";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { loadViewersStore } from "@ogw_internal/stores/viewers/load_store";
import { useDataStore } from "@ogw_front/stores/data";

type ShownItem = DataIdentified & { geode_object_type: GeodeObjectType };

interface FilterTargetIds {
  allIds: DataId[];
  targetIds: DataId[];
  untargetedIds: DataId[];
}

// A tool acts on the registered data its viewer shows, never on the data of another viewer
async function shownItems(viewerId: ViewerId): Promise<ShownItem[]> {
  const { contents } = await loadViewersStore();
  const shown = contents[viewerId] ?? [];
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

export { shownItems, targetsOf };
export type { FilterTargetIds, ShownItem };
