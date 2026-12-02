import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { SceneId } from "@ogw_internal/stores/scenes/types";
import { useScenesStore } from "@ogw_front/stores/scenes";

// A filter acts on the data of its scene only: the filter panels list and send these
function sceneItems<Item extends { data_id: DataId }>(
  sceneId: SceneId,
  items: readonly Item[],
): Item[] {
  const shown = useScenesStore().contents[sceneId] ?? [];
  return items.filter((item) => shown.includes(item.data_id));
}

export { sceneItems };
