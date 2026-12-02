import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useViewersStore } from "@ogw_front/stores/viewers";

// A filter acts on the data of its viewer only: the filter panels list and send these
function viewerItems<Item extends { data_id: DataId }>(
  viewerId: ViewerId,
  items: readonly Item[],
): Item[] {
  const shown = useViewersStore().contents[viewerId] ?? [];
  return items.filter((item) => shown.includes(item.data_id));
}

export { viewerItems };
