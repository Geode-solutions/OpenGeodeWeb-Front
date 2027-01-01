<script setup lang="ts">
import {
  type TreeMenuPayload,
  isObjectTreeRowViewable,
  withPendingImports,
} from "@ogw_front/utils/treeview";
import { isOnlineRow, useOnlineRows } from "@ogw_front/composables/online_rows";
import CommonTreeView from "@ogw_front/components/Viewer/ObjectTree/Base/CommonTreeView.vue";
import type { DisplayItem } from "@ogw_front/composables/virtual_tree";
import type { GlobalObjectsTreeItem } from "@ogw_front/types/props/viewer/object_tree";
import ObjectRowActions from "@ogw_front/components/Viewer/ObjectTree/Base/ObjectRowActions.vue";
import ObjectTreeControls from "@ogw_front/components/Viewer/ObjectTree/Base/Controls.vue";
import ObjectTreeItemLabel from "@ogw_front/components/Viewer/ObjectTree/Base/ItemLabel.vue";
import type { TreeNodeId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useTreeFilter } from "@ogw_front/composables/tree_filter";
import { useTreeRowHover } from "@ogw_front/composables/tree_row_hover";
import { useTreeVisibility } from "@ogw_front/composables/tree_visibility";
import { useTreeviewStore } from "@ogw_front/stores/treeview";
import { useViewersStore } from "@ogw_front/stores/viewers";

interface Props {
  viewerId: ViewerId;
}
const { viewerId } = defineProps<Props>();

const treeviewStore = useTreeviewStore(viewerId);
const viewersStore = useViewersStore();
const online = useOnlineRows(viewerId);
const { linkedRow, handleHoverEnter, handleHoverLeave, onRowEnter, onRowLeave, onRowClick } =
  useTreeRowHover(viewerId);
const { isRowViewable } = useTreeVisibility(viewerId);
const tree = useTemplateRef("tree");

interface Emits {
  "show-menu": [payload: TreeMenuPayload];
}
const emit = defineEmits<Emits>();

const mainView = computed<GlobalObjectsTreeItem>(() => treeviewStore.opened_views[0]);
const opened = computed<TreeNodeId[]>({
  get: () => mainView.value?.opened || [],
  set: (val) => treeviewStore.setOpened(mainView.value?.id ?? "", val),
});

const {
  search,
  sortType,
  filterOptions,
  processedItems,
  availableFilterOptions,
  toggleSort,
  customFilter,
  applySearchFilter,
} = useTreeFilter(() => withPendingImports(treeviewStore.items, viewersStore.pendingImports), {
  recursiveSort: true,
});

// The online data come first, out of the data sort and filters
const displayedItems = computed(() => [...online.rows.value, ...processedItems.value]);

// The online rows are never filtered out by the search
function onUpdateSelection(newSelection: TreeNodeId[]): void {
  online.updateShown(newSelection);
  const data = newSelection.filter((id) => !isOnlineRow(id));
  treeviewStore.selection = applySearchFilter(data, treeviewStore.selection);
}

const visibleSelection = computed<TreeNodeId[]>(() => [
  ...applySearchFilter(treeviewStore.selection, []),
  ...online.shownIds.value,
]);

// The row to reveal, once this tree lists it: a data is added to each viewer a while after its import starts
const listedRowToReveal = computed<TreeNodeId | undefined>(() => {
  const rowId = viewersStore.rowToReveal;
  if (rowId === undefined) {
    return undefined;
  }
  const isListed = processedItems.value.some((group) =>
    group.children?.some((row) => row.id === rowId),
  );
  return isListed ? rowId : undefined;
});

// The first row of an import is scrolled to once it is rendered, in its unfolded group
watch(
  listedRowToReveal,
  (rowId) => {
    if (rowId !== undefined) {
      tree.value?.scrollToRow(rowId);
    }
  },
  { flush: "post" },
);

function showMenu(event: MouseEvent, item: GlobalObjectsTreeItem): void {
  const actualItem = item.raw ?? item;
  if (actualItem.loading) {
    return;
  }
  if (isOnlineRow(actualItem.id)) {
    const onlineMenu = online.menuOf(event, actualItem.id);
    if (onlineMenu) {
      emit("show-menu", onlineMenu);
    }
    return;
  }
  if (!actualItem.children) {
    emit("show-menu", { event, itemId: actualItem.id });
    return;
  }
  const childIds = actualItem.children.map((child) => child.id);
  emit("show-menu", {
    event,
    itemId: actualItem.id,
    context_type: "geode_object_type",
    targetIds: applySearchFilter(childIds),
  });
}

function expandAll(): void {
  const allIds: TreeNodeId[] = [];
  function traverse(itemsList: GlobalObjectsTreeItem[]): void {
    for (const item of itemsList) {
      if (item.children && item.children.length > 0) {
        allIds.push(item.id);
        traverse(item.children);
      }
    }
  }
  traverse(displayedItems.value);
  opened.value = allIds;
}
</script>

<template>
  <div class="tree-view-container">
    <ObjectTreeControls
      v-model:search="search"
      :sort-type="sortType"
      :filter-options="filterOptions"
      :available-filter-options="availableFilterOptions"
      :is-collapsed="opened.length === 0"
      @toggle-sort="toggleSort"
      @collapse-all="opened = []"
      @expand-all="expandAll"
    />

    <CommonTreeView
      ref="tree"
      :selected="visibleSelection"
      v-model:opened="opened"
      v-model:active="treeviewStore.activeItems"
      :items="displayedItems"
      :options="{
        selection: { selectable: true },
        search,
        customFilter,
      }"
      :scroll-top="mainView?.scrollTop || 0"
      :linked="linkedRow"
      :is-row-viewable="isRowViewable"
      class="transparent-treeview virtual-tree-height"
      @update:selected="(val) => onUpdateSelection(val as string[])"
      @update:scroll-top="treeviewStore.setScrollTop(mainView?.id ?? '', $event)"
      @hover:enter="
        ({ item, immediate }) =>
          handleHoverEnter({ item: item as unknown as GlobalObjectsTreeItem, immediate })
      "
      @hover:leave="
        ({ item }) => handleHoverLeave({ item: item as unknown as GlobalObjectsTreeItem })
      "
      @mouseenter:item="onRowEnter($event.id as string)"
      @mouseleave:item="onRowLeave"
      @click:item="onRowClick($event.id as string)"
      @contextmenu="showMenu($event.event, $event.item as unknown as GlobalObjectsTreeItem)"
    >
      <template #title="{ item, isLeaf }">
        <ObjectTreeItemLabel
          :viewer-id="viewerId"
          :item="item as unknown as DisplayItem"
          :is-leaf="isLeaf"
          :show-crs="isLeaf && !isOnlineRow(item.id as string)"
          :is-new="viewersStore.newDataIds.has(item.id as string)"
          @contextmenu="showMenu($event, item as unknown as GlobalObjectsTreeItem)"
        />
      </template>

      <template #append="{ item }">
        <ObjectRowActions :viewer-id="viewerId" :item="item" />
      </template>
    </CommonTreeView>
  </div>
</template>

<style scoped>
.tree-view-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-height: 0;
}

.virtual-tree-height {
  flex-grow: 1;
  min-height: 0;
}

.transparent-treeview {
  background-color: transparent;
  margin: 2px 0;
}
</style>
