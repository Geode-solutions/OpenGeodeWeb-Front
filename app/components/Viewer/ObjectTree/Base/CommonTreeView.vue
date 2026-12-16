<script setup lang="ts">
import { type DisplayItem, type EmitFn, useVirtualTree } from "@ogw_front/composables/virtual_tree";
import type { LinkedTreeRow, TreeRowHoverPayload } from "@ogw_front/types/props/viewer/object_tree";
import type { Pixels } from "@ogw_front/types/ui";
import StickyHeader from "@ogw_front/components/Viewer/ObjectTree/Base/StickyHeader.vue";
import type { TreeNodeId } from "@ogw_front/types/identifiers";
import TreeRow from "@ogw_front/components/Viewer/ObjectTree/Base/TreeRow.vue";
import type { TreeRowIndex } from "@ogw_front/types/tree";
import type { VirtualTreeProps } from "@ogw_front/composables/virtual_tree_types";
import { useTreeKeyboardNav } from "@ogw_front/composables/tree_keyboard_nav";
import { useTreeScroll } from "@ogw_front/composables/tree_scroll";

// What a tree row sends when it is right-clicked
interface TreeRowContextMenuPayload {
  event: MouseEvent;
  item: DisplayItem["raw"];
}

interface Props {
  items: unknown[];
  opened: unknown[];
  selected: unknown[];
  active: unknown[];
  scrollTop: Pixels;
  options: Record<string, unknown>;
  // Row tinted from outside the tree, e.g. while its model tree header is hovered
  linked?: LinkedTreeRow;
  // Whether a row shows its visibility toggle: the view knows which data a row stands for
  isRowViewable: (item: DisplayItem) => boolean;
}
const {
  items,
  opened,
  selected,
  active,
  scrollTop,
  options,
  linked = undefined,
  isRowViewable,
} = defineProps<Props>();

const treeWrapper = ref<HTMLDivElement | undefined>(undefined);

interface Emits {
  "update:opened": [opened: unknown[]];
  "update:selected": [selected: unknown[]];
  "update:active": [active: unknown[]];
  "click:item": [item: DisplayItem["raw"]];
  "update:scrollTop": [scrollTop: Pixels];
  "hover:enter": [payload: TreeRowHoverPayload];
  "hover:leave": [payload: TreeRowHoverPayload];
  // The whole row, its eye button included, and loading or not: hover:* are for the highlight in the viewer
  "row:enter": [item: DisplayItem["raw"]];
  "row:leave": [item: DisplayItem["raw"]];
  contextmenu: [payload: TreeRowContextMenuPayload];
}
const emit = defineEmits<Emits>();

const {
  actualItemProps,
  actualSelection,
  displayItems,
  toggleOpen,
  toggleSelect,
  isSelected,
  getIndeterminate,
} = useVirtualTree(
  computed(
    () =>
      ({
        items,
        opened,
        selected,
        active,
        ...options,
      }) as unknown as VirtualTreeProps,
  ),
  emit as EmitFn,
);

const { virtualScrollRef, stickyHeader, handleScroll, scrollToIndex, getScrollInfo } =
  useTreeScroll(
    computed(() => ({ scrollTop })),
    emit as EmitFn,
    displayItems,
    actualItemProps,
  );

const focusedIndex = ref<TreeRowIndex>(-1);
const lastActiveIndex = ref<TreeRowIndex>(-1);

function applyRangeSelect(newActive: Set<unknown>, index: TreeRowIndex): void {
  const start = Math.min(lastActiveIndex.value, index);
  const end = Math.max(lastActiveIndex.value, index);
  for (let i = start; i <= end; i += 1) {
    const rowItem = displayItems.value[i];
    if (rowItem && rowItem.isLeaf) {
      newActive.add(rowItem.raw[actualItemProps.value.value]);
    }
  }
}

function applyToggleActive(
  newActive: Set<unknown>,
  id: unknown,
  index: TreeRowIndex | undefined,
): void {
  if (newActive.has(id)) {
    newActive.delete(id);
  } else {
    newActive.add(id);
  }
  if (index !== undefined) {
    lastActiveIndex.value = index;
  }
}

function handleMultiSelectClick(
  item: DisplayItem,
  index: TreeRowIndex | undefined,
  event: MouseEvent | KeyboardEvent,
): void {
  const newActive = new Set(active);
  const id = item.raw[actualItemProps.value.value];
  if (event.shiftKey && lastActiveIndex.value !== -1 && index !== undefined) {
    applyRangeSelect(newActive, index);
  } else {
    applyToggleActive(newActive, id, index);
  }
  emit("update:active", [...newActive]);
}

function handleNormalClick(item: DisplayItem, index: TreeRowIndex | undefined): void {
  if (!item.isLeaf) {
    toggleOpen(item.raw);
    return;
  }
  emit("update:active", [item.raw[actualItemProps.value.value]]);
  if (index !== undefined) {
    lastActiveIndex.value = index;
  }
  emit("click:item", item.raw);
}

function isMultiSelectEvent(event: MouseEvent | KeyboardEvent): void {
  return event.ctrlKey || event.metaKey || event.shiftKey;
}

function handleItemClick(
  item: DisplayItem,
  index: TreeRowIndex | undefined,
  event?: MouseEvent | KeyboardEvent,
): void {
  // A row still loading cannot be shown, hidden or picked yet
  if (item.raw.loading === true) {
    return;
  }
  if (index !== undefined) {
    focusedIndex.value = index;
  }
  if (Boolean(event) && isMultiSelectEvent(event)) {
    handleMultiSelectClick(item, index, event);
  } else {
    handleNormalClick(item, index);
  }
}

function selectAllLeaves(): void {
  const leafIds = displayItems.value
    .filter((rowItem) => rowItem.isLeaf)
    .map((rowItem) => rowItem.raw[actualItemProps.value.value]);
  emit("update:active", leafIds);
}

function clearActive(): boolean {
  if (active.length === 0) {
    return false;
  }
  lastActiveIndex.value = -1;
  emit("update:active", []);
  return true;
}

// Hovering the tree gives it the keyboard, unless a field (its search) is being typed in
function focusOnHover(): void {
  const { activeElement } = document;
  if (activeElement instanceof HTMLInputElement || activeElement instanceof HTMLTextAreaElement) {
    return;
  }
  treeWrapper.value?.focus();
}

async function nextFrame(): Promise<void> {
  const { promise, resolve } = Promise.withResolvers<number>();
  requestAnimationFrame(resolve);
  await promise;
}

// Does nothing for a row that is not displayed, in a folded group or filtered out.
// The virtual scroll makes room for rows just added one frame later: scrolled to before, they are out of its reach
async function scrollToRow(id: TreeNodeId): Promise<void> {
  await nextFrame();
  await nextFrame();
  scrollToIndex(displayItems.value.findIndex((rowItem) => rowItem.id === id));
}
defineExpose({ scrollToRow });

const { handleKeyDown } = useTreeKeyboardNav(
  displayItems,
  emit as EmitFn,
  scrollToIndex,
  toggleOpen,
  handleItemClick,
  getScrollInfo,
  focusedIndex,
  selectAllLeaves,
  clearActive,
);
</script>

<template>
  <div
    ref="treeWrapper"
    class="common-tree-view-wrapper"
    tabindex="0"
    @keydown="handleKeyDown"
    @mousedown="treeWrapper?.focus()"
    @mouseenter="focusOnHover"
  >
    <StickyHeader
      v-if="stickyHeader"
      :item="stickyHeader"
      :item-props="actualItemProps"
      :selection="actualSelection"
      :is-selected="isSelected"
      :get-indeterminate="getIndeterminate"
      :is-row-viewable="isRowViewable"
      @toggle-open="toggleOpen"
      @toggle-select="toggleSelect"
    >
      <template #title="slotProps">
        <slot name="title" v-bind="slotProps" />
      </template>
    </StickyHeader>

    <v-virtual-scroll
      ref="virtualScrollRef"
      :items="displayItems"
      :item-height="actualItemProps.height"
      class="common-tree-view"
      @scroll="handleScroll"
    >
      <template #default="{ item, index }">
        <v-list-item
          data-testid="treeRowWrapper"
          :class="[
            'tree-row-wrapper',
            {
              'leaf-row': item.isLeaf,
              'is-focused': focusedIndex === index,
              'is-active': item.isActive,
              'is-linked': linked !== undefined && item.raw[actualItemProps.value] === linked.id,
              'is-loading': item.raw.loading === true,
            },
          ]"
          :style="
            linked !== undefined && item.raw[actualItemProps.value] === linked.id
              ? { '--row-link-color': linked.color }
              : undefined
          "
          class="pa-0"
          tabindex="-1"
          @mousedown.prevent
          @click="
            handleItemClick(item, index, $event);
            treeWrapper?.focus();
          "
          @contextmenu.prevent.stop="
            item.raw.loading !== true && emit('contextmenu', { event: $event, item: item.raw });
            treeWrapper?.focus();
          "
          @mouseenter="
            emit('row:enter', item.raw);
            item.raw.loading !== true && emit('hover:enter', { item });
          "
          @mouseleave="
            emit('row:leave', item.raw);
            item.raw.loading !== true && emit('hover:leave', { item });
          "
        >
          <TreeRow
            :item="item"
            :item-props="actualItemProps"
            :selection="actualSelection"
            :is-selected="isSelected"
            :get-indeterminate="getIndeterminate"
            :is-row-viewable="isRowViewable"
            @toggle-open="toggleOpen"
            @toggle-select="toggleSelect"
            @hover-eye-enter="emit('hover:leave', { item })"
            @hover-eye-leave="emit('hover:enter', { item })"
          >
            <template #title="slotProps">
              <slot name="title" v-bind="slotProps" />
            </template>
            <template #append="slotProps">
              <slot name="append" v-bind="slotProps" />
            </template>
          </TreeRow>
        </v-list-item>
      </template>
    </v-virtual-scroll>
  </div>
</template>

<style scoped>
.common-tree-view-wrapper {
  height: 100%;
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.common-tree-view-wrapper:focus {
  outline: none;
}

.common-tree-view {
  flex-grow: 1;
  min-height: 0;
  overflow-y: auto !important;
}

.v-list-item {
  background-color: transparent !important;
  transition: none !important;
}

.tree-row-wrapper {
  min-height: 28px !important;
  cursor: pointer;
  border-radius: var(--ogw-viewer-row-radius, 4px);
  margin: 0 2px;
  /* After the panel gutter, clear of the accent of a model tree */
  margin-left: calc(2px + var(--tree-box-content-inset, 0px));
}

.tree-row-wrapper.is-focused {
  background-color: rgba(var(--v-theme-on-surface), 0.08) !important;
  box-shadow: inset 0 0 0 2px rgba(var(--v-theme-on-surface), 0.15);
}

.tree-row-wrapper.is-active {
  background-color: rgba(var(--v-theme-primary), 0.3) !important;
}

.tree-row-wrapper.is-active::before {
  content: "";
  position: absolute;
  left: 0;
  top: 4px;
  bottom: 4px;
  width: 3px;
  border-radius: 2px;
  background-color: rgb(var(--v-theme-primary));
}

.tree-row-wrapper.is-active.is-focused {
  box-shadow: inset 0 0 0 2px rgba(var(--v-theme-primary), 0.6);
}

.tree-row-wrapper.is-loading {
  cursor: progress;
}

.tree-row-wrapper.is-loading :deep(.tree-title) {
  opacity: 0.6;
}

.tree-row-wrapper.is-linked {
  background-color: color-mix(in srgb, var(--row-link-color) 22%, transparent) !important;
  box-shadow: inset 0 0 0 2px var(--row-link-color);
}

.tree-row-wrapper:hover:not(.is-focused):not(.is-active) {
  background-color: rgba(var(--v-theme-on-surface), 0.04) !important;
}

:deep(.v-list-item__content) {
  padding: 0 !important;
  display: block !important;
}

:deep(.v-list-item__overlay) {
  display: none !important;
}
</style>
