<script setup lang="ts">
import type { Count, Tooltip } from "@ogw_front/types/ui";
import type {
  DisplayItem,
  ItemPropsConfig,
  SelectionConfig,
  TreeItem,
} from "@ogw_front/composables/virtual_tree";
import { openObject, openableObjectIcon } from "@ogw_front/utils/openable_objects";
import DelayedSpinner from "@ogw_front/components/Viewer/ObjectTree/Base/DelayedSpinner.vue";
import InfoTooltip from "@ogw_front/components/InfoTooltip.vue";

interface Props {
  item: DisplayItem;
  itemProps: ItemPropsConfig;
  selection: SelectionConfig;
  isSelected: (item: TreeItem) => boolean;
  getIndeterminate: (item: TreeItem) => boolean;
  // Given by the view: it knows which data a row stands for
  isRowViewable: (item: DisplayItem) => boolean;
}
const { item, itemProps, selection, isSelected, getIndeterminate, isRowViewable } =
  defineProps<Props>();

interface Emits {
  "toggle-open": [item: TreeItem];
  "toggle-select": [item: TreeItem];
  "hover-eye-enter": [item: unknown];
  "hover-eye-leave": [item: unknown];
}
const emit = defineEmits<Emits>();

const INDENT_STEP = 10;

// An object the viewer does not show (a horizon stack, a physical problem) is opened by its row
const openIcon = computed<string | undefined>(() => openableObjectIcon(item.raw.geode_object_type));
const isOpenable = computed<boolean>(() => openIcon.value !== undefined);
const showEyeButton = computed<boolean>(() => !isOpenable.value && isRowViewable(item));

function hintOf(hint: unknown): Tooltip | undefined {
  return typeof hint === "string" ? hint : undefined;
}
const disabledEyeHint = computed<Tooltip | undefined>(() => hintOf(item.raw.disabledEyeHint));
const warning = computed<Tooltip | undefined>(() => hintOf(item.raw.warning));

function isLoading(child: unknown): boolean {
  return (
    typeof child === "object" && child !== null && "loading" in child && child.loading === true
  );
}
const loadingChildren = computed<Count>(() =>
  Array.isArray(item.raw.children)
    ? item.raw.children.filter((child) => isLoading(child)).length
    : 0,
);
// A data, or a group of data, that cannot be shown or hidden yet
const isRowLoading = computed<boolean>(
  () =>
    isLoading(item.raw) ||
    (Array.isArray(item.raw.children) &&
      loadingChildren.value > 0 &&
      loadingChildren.value === item.raw.children.length),
);
// A folded group shows that some of its data are still loading
const showGroupSpinner = computed<boolean>(
  () => !item.isOpen && loadingChildren.value > 0 && !isRowLoading.value,
);

// A folded group shows it for its rows, however deep
function isDownloading(row: unknown, isFolded: boolean): boolean {
  if (typeof row !== "object" || row === null) {
    return false;
  }
  const isItself = "downloading" in row && row.downloading === true;
  const children = isFolded && "children" in row && Array.isArray(row.children) && row.children;
  return isItself || (children !== false && children.some((child) => isDownloading(child, true)));
}
const showDownloadSpinner = computed<boolean>(() => isDownloading(item.raw, !item.isOpen));

function handleRowClick(event: MouseEvent): void {
  if (isOpenable.value) {
    if (!item.isLeaf) {
      return;
    }

    event.stopPropagation();
    event.preventDefault();
    openObject(item.raw);
  }
}
</script>

<template>
  <div class="tree-row-content d-flex align-center px-2 ps-2 w-100" @click="handleRowClick">
    <div
      v-if="item.depth > 0"
      class="flex-shrink-0"
      :style="{ width: `${item.depth * INDENT_STEP}px` }"
    />

    <div class="d-flex align-center flex-shrink-0">
      <v-icon
        v-if="item.isExpandable"
        :data-testid="item.isOpen ? 'collapseTreeRowButton' : 'expandTreeRowButton'"
        :icon="item.isOpen ? 'ph-caret-down' : 'ph-caret-right'"
        :class="item.isLeaf ? 'icon-placeholder' : 'me-1'"
        @click.stop="$emit('toggle-open', item.raw)"
      />
      <div v-else class="icon-placeholder" />

      <template v-if="selection.selectable">
        <div
          v-if="isRowLoading"
          data-testid="loadingObjectSpinner"
          class="loading-spinner d-flex align-center justify-center flex-shrink-0"
        >
          <v-progress-circular indeterminate size="14" width="2" color="primary" />
        </div>
        <v-btn
          v-else-if="isOpenable && item.isLeaf"
          data-testid="openObjectButton"
          :icon="openIcon"
          variant="text"
          density="compact"
          class="flex-shrink-0"
          style="z-index: 4"
          @click.stop="openObject(item.raw)"
          @mousedown.stop
        />
        <!-- A disabled button has no pointer events: its tooltip is on what surrounds it -->
        <span
          v-else-if="showEyeButton && disabledEyeHint !== undefined"
          data-testid="disabledEye"
          class="flex-shrink-0"
          @click.stop
          @mousedown.stop
        >
          <v-btn
            data-testid="hiddenObjectEyeButton"
            icon="ph-eye-slash"
            variant="text"
            density="compact"
            disabled
          />
          <InfoTooltip :text="disabledEyeHint" />
        </span>
        <v-btn
          v-else-if="showEyeButton"
          :data-testid="
            getIndeterminate(item.raw)
              ? 'indeterminateObjectEyeButton'
              : isSelected(item.raw)
                ? 'visibleObjectEyeButton'
                : 'hiddenObjectEyeButton'
          "
          :icon="
            getIndeterminate(item.raw)
              ? 'ph-eye'
              : isSelected(item.raw)
                ? 'ph-fill ph-eye'
                : 'ph-eye-slash'
          "
          variant="text"
          density="compact"
          class="flex-shrink-0"
          @click.stop="$emit('toggle-select', item.raw)"
          @mousedown.stop
          @mouseenter="$emit('hover-eye-enter', item.raw)"
          @mouseleave="$emit('hover-eye-leave', item.raw)"
        />
      </template>
    </div>

    <div class="tree-title flex-grow-1 overflow-hidden d-flex align-center ms-1 pt-1">
      <slot name="title" :item="item.raw" :is-leaf="item.isLeaf">
        <v-list-item-title
          :class="{ 'font-weight-bold': !item.isLeaf }"
          class="text-high-emphasis"
          style="font-size: 0.8rem !important"
        >
          {{ item.raw[itemProps.title] || item.id }}
        </v-list-item-title>
      </slot>
    </div>

    <v-progress-circular
      v-if="showGroupSpinner"
      data-testid="loadingGroupSpinner"
      indeterminate
      size="12"
      width="2"
      color="primary"
      class="flex-shrink-0 ms-2"
    />

    <span
      v-if="warning !== undefined"
      data-testid="rowWarning"
      class="flex-shrink-0 ms-2"
      role="img"
      tabindex="0"
      :aria-label="warning"
    >
      <v-icon icon="ph-warning" size="14" color="warning" />
      <InfoTooltip :text="warning" />
    </span>

    <DelayedSpinner v-if="showDownloadSpinner" data-testid="downloadingRowSpinner" />

    <div class="ms-auto d-flex align-center">
      <slot name="append" :item="item.raw" />
    </div>
  </div>
</template>

<style scoped>
.tree-row-content {
  min-height: 28px;
}

.icon-placeholder {
  width: 24px;
}

.tree-title {
  min-height: 24px;
}

/* Same footprint as the eye button it stands in for */
.loading-spinner {
  width: 28px;
  height: 28px;
}
</style>
