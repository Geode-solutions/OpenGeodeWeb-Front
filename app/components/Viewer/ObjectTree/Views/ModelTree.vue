<script setup lang="ts">
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { ModelTreeItem, TreeRowHoverPayload } from "@ogw_front/types/props/viewer/object_tree";
import {
  extractBlockIds,
  extractComponentIds,
  getLeafBlockIds,
} from "@ogw_front/utils/model_tree_items";
import CommonTreeView from "@ogw_front/components/Viewer/ObjectTree/Base/CommonTreeView.vue";
import FetchingData from "@ogw_front/components/FetchingData.vue";
import type { ModelComponentMenuPayload } from "@ogw_front/utils/treeview";
import ObjectTreeControls from "@ogw_front/components/Viewer/ObjectTree/Base/Controls.vue";
import ObjectTreeItemLabel from "@ogw_front/components/Viewer/ObjectTree/Base/ItemLabel.vue";
import PhysicalPropertyActions from "@ogw_front/components/Viewer/ObjectTree/Base/PhysicalPropertyActions.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useHoverhighlight } from "@ogw_front/composables/hover_highlight";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useModelTreeRows } from "@ogw_front/composables/model_tree_rows";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

interface Props {
  viewerId: ViewerId;
  id: ModelId;
}
const { viewerId, id } = defineProps<Props>();

const { onHoverEnter, onHoverLeave } = useHoverhighlight(viewerId);
const hybridViewerStore = useHybridViewerStore(viewerId);
interface Emits {
  "show-menu": [payload: ModelComponentMenuPayload];
}
const emit = defineEmits<Emits>();

const treeviewStore = useTreeviewStore(viewerId);
const dataStore = useDataStore();

const {
  isLoading,
  collectionTypes,
  selection: visibleComponents,
  updateVisibility,
  search,
  sortType,
  filterOptions,
  availableFilterOptions,
  toggleSort,
  customFilter,
  components,
  items,
  propertiesById,
  opened,
  isCollapsed,
  collapseAll,
  expandAll,
} = useModelTreeRows(viewerId, id);

const currentView = computed(() => treeviewStore.opened_views.find((view) => view.id === id));

function isCollectionNode(item: ModelTreeItem): boolean {
  return collectionTypes.value.has(item.category ?? item.id);
}

function showContextMenu(event: MouseEvent, item: ModelTreeItem): void {
  const actualItem = item.raw || item;
  // Only the components and their types have a menu
  if (
    actualItem.relation !== undefined ||
    actualItem.section !== undefined ||
    actualItem.physical_property !== undefined
  ) {
    return;
  }
  if (isCollectionNode(actualItem)) {
    emit("show-menu", {
      event,
      itemId: id,
      context_type: "model_component_type",
      modelId: id,
      modelComponentType: actualItem.category ?? actualItem.id,
      targetComponentIds: extractComponentIds(actualItem),
    });
    return;
  }
  const typeId = actualItem.category || actualItem.id;
  const typeItem = components.value.find((type) => type.id === typeId);
  const targetComponentIds = typeItem?.children?.map((child) => child.id);
  emit("show-menu", {
    event,
    itemId: actualItem.category ? actualItem.id : id,
    context_type: actualItem.category ? "model_component" : "model_component_type",
    modelId: id,
    modelComponentType: actualItem.category ? undefined : actualItem.id,
    targetComponentIds,
  });
}

function handleHoverEnter({ item, immediate = false }: TreeRowHoverPayload<ModelTreeItem>): void {
  const actualItem = item.raw || item;

  if (
    actualItem.section !== undefined ||
    (!actualItem.category && (!actualItem.children || actualItem.children.length === 0))
  ) {
    return;
  }

  const blockIdsToHover = extractBlockIds(actualItem);
  onHoverEnter(id, () => blockIdsToHover, "model", immediate);
}

function handleHoverLeave(): void {
  onHoverLeave(id);
}
</script>

<template>
  <div class="tree-view-container">
    <ObjectTreeControls
      v-model:search="search"
      :sort-type="sortType"
      :filter-options="filterOptions"
      :available-filter-options="availableFilterOptions"
      :is-collapsed="isCollapsed"
      @toggle-sort="toggleSort"
      @collapse-all="collapseAll"
      @expand-all="expandAll"
    />

    <FetchingData v-if="isLoading" :size="48" :width="4" text="" />

    <CommonTreeView
      v-else
      :selected="visibleComponents"
      v-model:opened="opened"
      v-model:active="treeviewStore.activeItems"
      :items="items"
      :options="{
        selection: { selectable: true, strategy: 'classic' },
        search,
        customFilter,
      }"
      :scroll-top="currentView?.scrollTop || 0"
      class="transparent-treeview virtual-tree-height"
      :is-row-viewable="(row) => row.raw.section === undefined && dataStore.isViewable(id)"
      @update:selected="(val) => updateVisibility(val as ModelComponentId[])"
      @update:scroll-top="treeviewStore.setScrollTop(id, $event)"
      @hover:enter="
        ({ item, immediate }) =>
          handleHoverEnter({ item: item as unknown as ModelTreeItem, immediate })
      "
      @hover:leave="handleHoverLeave"
      @contextmenu="showContextMenu($event.event, $event.item as unknown as ModelTreeItem)"
    >
      <template #title="{ item, isLeaf }">
        <ViewerObjectTreeBaseSectionTitle
          v-if="(item as unknown as ModelTreeItem).section"
          :section="(item as unknown as ModelTreeItem).section!"
          :title="(item as unknown as ModelTreeItem).title ?? ''"
        />
        <ObjectTreeItemLabel
          v-else
          :viewer-id="viewerId"
          :item="item as unknown as TreeRowHoverPayload['item']"
          :is-leaf="isLeaf"
          :model-id="id"
          show-tooltip
          class="text-body-1"
          @contextmenu="showContextMenu($event, item as unknown as ModelTreeItem)"
        />
      </template>

      <template #append="{ item }">
        <PhysicalPropertyActions
          v-if="
            (item as unknown as ModelTreeItem).physical_property !== undefined ||
            (item as unknown as ModelTreeItem).physical_value !== undefined
          "
          :viewer-id="viewerId"
          :model-id="id"
          :row="item as unknown as ModelTreeItem"
          :node="propertiesById.get((item as unknown as ModelTreeItem).id)"
        />
        <ViewerObjectTreeBaseFocusButton
          v-if="
            !(item as unknown as ModelTreeItem).section &&
            getLeafBlockIds(item as unknown as ModelTreeItem).length > 0
          "
          @focus="
            hybridViewerStore.focusCameraOnObject(
              id,
              getLeafBlockIds(item as unknown as ModelTreeItem),
            )
          "
        />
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
}

/* A line between the sections: a border would change the height the virtual scroll counts on */
:deep(.v-virtual-scroll__item + .v-virtual-scroll__item:has(.model-tree-section)) {
  box-shadow: inset 0 1px rgba(var(--v-border-color), var(--v-border-opacity));
}

:deep(.v-list-item__overlay) {
  display: none !important;
}
</style>
