import { ONLINE_GROUP_ID, TOPOGRAPHY_ID, isOnlineId } from "@ogw_front/utils/online_tree";
import { type TreeMenuPayload, compareSelections } from "@ogw_front/utils/treeview";
import { basemapGroup, isBasemapId, mapId, nextBasemapMaps } from "@ogw_front/utils/basemap_tree";
import type { ComputedRef } from "vue";
import type { GlobalObjectsTreeItem } from "@ogw_front/types/props/viewer/object_tree";
import type { TreeNodeId } from "@ogw_front/types/identifiers";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useOnlineGroupStore } from "@ogw_front/stores/online_group";
import { useTopographyStore } from "@ogw_front/stores/topography";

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

// How the eye of each online data, or the one of the group, changes what is shown
function useOnlineEyes(): UpdateShown {
  const basemapStore = useBasemapStore();
  const topographyStore = useTopographyStore();
  const onlineGroupStore = useOnlineGroupStore();

  function updateShown(added: readonly TreeNodeId[], removed: readonly TreeNodeId[]): void {
    if (isGroupClick(added, removed)) {
      onlineGroupStore.toggle();
      return;
    }
    onlineGroupStore.forget();
    const maps = nextBasemapMaps(basemapStore.maps, basemapStore.shown, added, removed);
    void onlineGroupStore.showMaps(maps);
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
  const onlineGroupStore = useOnlineGroupStore();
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
    const group: GlobalObjectsTreeItem = {
      id: ONLINE_GROUP_ID,
      title: $i18n.t("onlineData.title"),
      children: [basemapGroup(), topography],
    };
    if (!onlineGroupStore.canToggle) {
      group.disabledEyeHint = $i18n.t("onlineData.nothingToShow");
    }
    return [group];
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
