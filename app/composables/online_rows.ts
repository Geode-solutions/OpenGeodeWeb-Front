import {
  type MapStyle,
  basemapGroup,
  isBasemapId,
  mapId,
  nextBasemapMaps,
} from "@ogw_front/utils/basemap_tree";
import { ONLINE_GROUP_ID, TOPOGRAPHY_ID, isOnlineId } from "@ogw_front/utils/online_tree";
import { type TreeMenuPayload, compareSelections } from "@ogw_front/utils/treeview";
import type { ComputedRef } from "vue";
import type { GlobalObjectsTreeItem } from "@ogw_front/types/props/viewer/object_tree";
import type { TreeNodeId } from "@ogw_front/types/identifiers";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useTopographyStore } from "@ogw_front/stores/topography";

// What is on among the online data
interface OnlineShown {
  maps: boolean;
  topography: boolean;
}

interface OnlineRows {
  // The rows listed before the data
  rows: ComputedRef<GlobalObjectsTreeItem[]>;
  shownIds: ComputedRef<TreeNodeId[]>;
  updateShown: (newSelection: readonly TreeNodeId[]) => void;
  menuOf: (event: MouseEvent, id: TreeNodeId) => TreeMenuPayload | undefined;
}

type UpdateShown = (added: readonly TreeNodeId[], removed: readonly TreeNodeId[]) => void;

function isOnlineRow(id: TreeNodeId): boolean {
  return isBasemapId(id) || isOnlineId(id);
}

function menuOf(event: MouseEvent, id: TreeNodeId): TreeMenuPayload | undefined {
  if (isBasemapId(id)) {
    return { event, itemId: id, context_type: "basemap" };
  }
  if (id === TOPOGRAPHY_ID) {
    return { event, itemId: id, context_type: "topography" };
  }
  return undefined;
}

// The tree changes the group and all its rows on a click on the group, its rows only when they were all on
function isGroupClick(added: readonly TreeNodeId[], removed: readonly TreeNodeId[]): boolean {
  return added.includes(ONLINE_GROUP_ID) || (removed.includes(TOPOGRAPHY_ID) && removed.length > 1);
}

// What is shown of each online data, and how its eye or the one of the group changes it
function useOnlineEyes(): UpdateShown {
  const basemapStore = useBasemapStore();
  const topographyStore = useTopographyStore();
  // What the eye of the group hid
  let hiddenByGroup: OnlineShown | undefined = undefined;

  async function showMaps(maps: MapStyle[]): Promise<void> {
    if (maps.join(",") === basemapStore.maps.join(",")) {
      return;
    }
    try {
      await basemapStore.setMaps(maps);
    } catch {
      // Already reported by the request feedback
    }
  }

  // The group never downloads the topography: it only shows the one already there
  function showable({ maps, topography }: OnlineShown): OnlineShown {
    return { maps, topography: topography && topographyStore.isReady() };
  }

  // Hides what is on, or shows it again. What was off on its own stays off
  function toggleGroup(): void {
    const shown = { maps: basemapStore.maps.length > 0, topography: topographyStore.shown };
    if (shown.maps || shown.topography) {
      hiddenByGroup = shown;
      void showMaps([]);
      if (shown.topography) {
        void topographyStore.setShown(false);
      }
      return;
    }
    const every = { maps: true, topography: true };
    let next = showable(hiddenByGroup ?? every);
    if (!next.maps && !next.topography) {
      next = showable(every);
    }
    hiddenByGroup = undefined;
    if (next.maps) {
      void showMaps([...basemapStore.shown]);
    }
    if (next.topography) {
      void topographyStore.setShown(true);
    }
  }

  function updateShown(added: readonly TreeNodeId[], removed: readonly TreeNodeId[]): void {
    if (isGroupClick(added, removed)) {
      toggleGroup();
      return;
    }
    hiddenByGroup = undefined;
    void showMaps(nextBasemapMaps(basemapStore.maps, basemapStore.shown, added, removed));
    if (added.includes(TOPOGRAPHY_ID) || removed.includes(TOPOGRAPHY_ID)) {
      void topographyStore.setShown(added.includes(TOPOGRAPHY_ID));
    }
  }

  return updateShown;
}

// The maps and the topography in the objects tree. Their rows show the state of their stores: they are never stored
// In the data selection
function useOnlineRows(): OnlineRows {
  const basemapStore = useBasemapStore();
  const topographyStore = useTopographyStore();
  const { $i18n } = useNuxtApp();
  const updateEyes = useOnlineEyes();

  const rows = computed<GlobalObjectsTreeItem[]>(() => {
    if (!basemapStore.available) {
      return [];
    }
    const topography = {
      id: TOPOGRAPHY_ID,
      title: $i18n.t("onlineData.topography"),
      downloading: topographyStore.loading,
    };
    const title = $i18n.t("onlineData.title");
    return [{ id: ONLINE_GROUP_ID, title, children: [basemapGroup(), topography] }];
  });
  const shownIds = computed(() => [
    ...basemapStore.maps.map((mapStyle) => mapId(mapStyle)),
    ...[TOPOGRAPHY_ID].filter(() => topographyStore.shown),
  ]);

  function updateShown(newSelection: readonly TreeNodeId[]): void {
    const { added, removed } = compareSelections(newSelection, shownIds.value);
    if ([...added, ...removed].some((id) => isOnlineRow(id))) {
      updateEyes(added, removed);
    }
  }

  return { rows, shownIds, updateShown, menuOf };
}

export { isOnlineRow, useOnlineRows };
