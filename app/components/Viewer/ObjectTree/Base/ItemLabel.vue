<script setup lang="ts">
import { type DataItem, useDataStore } from "@ogw_front/stores/data";
import type { GeodeIdentified, ModelId, TreeNodeId } from "@ogw_front/types/identifiers";
import type { Label, Title, Tooltip } from "@ogw_front/types/ui";
import { formatCrs, formatCrsCode } from "@ogw_front/utils/crs";
import ComponentRelations from "@ogw_front/components/Viewer/ObjectTree/Base/ComponentRelations.vue";
import CopyButton from "@ogw_front/components/CopyButton.vue";
import type { DisplayItem } from "@ogw_front/composables/virtual_tree";
import type { ModelComponentType } from "@ogw_front/types/model";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { isLocalWire } from "@ogw_front/utils/wire";
import { middleTruncate } from "@ogw_front/utils/string";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { useLiveDataItem } from "@ogw_front/composables/live_data_item";
import { useResponsiveMiddleTruncate } from "@ogw_front/composables/responsive_middle_truncate";

// The domain object a label shows: a data, a group or a model component
interface LabeledTreeItem extends Partial<GeodeIdentified> {
  id: TreeNodeId;
  title?: Title;
  is_active?: boolean;
  category?: ModelComponentType;
  children?: unknown[];
}

const feedbackStore = useFeedbackStore();

interface Props {
  viewerId: ViewerId;
  item: DisplayItem;
  isLeaf: boolean;
  showCrs?: boolean;
  // Imported last and not seen yet
  isNew?: boolean;
  modelId?: ModelId;
}
const {
  viewerId,
  item,
  isLeaf,
  showCrs = false,
  isNew = false,
  modelId = "",
} = defineProps<Props>();

interface Emits {
  contextmenu: [event: MouseEvent];
  mouseenter: [];
  mouseleave: [];
}
const emit = defineEmits<Emits>();

const labelContainer = useTemplateRef("label-container");
const { width: containerWidth } = useElementSize(labelContainer);

// The item prop can be either a DisplayItem wrapper (with a `.raw` domain object) or the domain object itself when this component is used outside CommonTreeView's slot machinery; the domain object always carries an id/title at runtime.
const actualItem = computed<LabeledTreeItem>(
  () => (item.raw || item) as unknown as LabeledTreeItem,
);

const TOOLTIP_NAME_MAX_LENGTH = 40;
const TOOLTIP_NAME_START_CHARS = 10;
const TOOLTIP_NAME_END_CHARS = 8;

const displayTitle = useResponsiveMiddleTruncate(() => actualItem.value.title, containerWidth);

const tooltipTitle = computed<Title>(() =>
  middleTruncate(
    actualItem.value.title,
    TOOLTIP_NAME_MAX_LENGTH,
    TOOLTIP_NAME_START_CHARS,
    TOOLTIP_NAME_END_CHARS,
  ),
);

const crsStore = useCrsStore();
const tooltipOpen = ref(false);
// Only top-level data carry a CRS: their stored item is read live, and only while the
// Tooltip is open, so the rows of a long tree do not each keep a database query
const dataItem = useLiveDataItem(() =>
  showCrs && tooltipOpen.value ? actualItem.value.id : undefined,
);
const crsLabel = computed<Label>(
  () =>
    middleTruncate(
      formatCrs(dataItem.value?.crs),
      TOOLTIP_NAME_MAX_LENGTH,
      TOOLTIP_NAME_START_CHARS,
      TOOLTIP_NAME_END_CHARS,
    ) ?? "",
);

// Read from the store map: one database query for the whole tree, not one per row
const dataStore = useDataStore();
const storedItem = computed<DataItem | undefined>(() => {
  if (!showCrs) {
    return undefined;
  }
  return dataStore.itemsById.get(actualItem.value.id);
});

// Read from the store map: one database query for the whole tree, not one per row
const mismatched = computed(() => showCrs && crsStore.mismatchedCrs.has(actualItem.value.id));
const mismatchTooltip = computed<Tooltip>(() => {
  const project = formatCrsCode(crsStore.projectCrs);
  const crs = crsStore.mismatchedCrs.get(actualItem.value.id);
  if (crs === undefined) {
    return `No CRS, project in ${project}. Georeference it to show it on the map.`;
  }
  return `In ${formatCrsCode(crs)}, project in ${project}. Convert it to show it on the map.`;
});

// A wire or a well without 3D CRS is drawn from its native 1D coordinates
const localCoordinates = computed<boolean>(() => isLocalWire(storedItem.value));

// The warning opens the CRS dialog of the data, when the app hosts it
function editCrs(): void {
  if (crsStore.crsEditEnabled) {
    crsStore.requestCrsEdit(actualItem.value.id, viewerId);
  }
}

const tooltipDisabled = computed<boolean>(() => {
  if (actualItem.value.category !== undefined) {
    return false;
  }
  if (isLeaf !== undefined) {
    return !isLeaf;
  }
  return actualItem.value.children && actualItem.value.children.length > 0;
});

function notifyCopied(label: Label): void {
  feedbackStore.add_success(`${label} copied to clipboard`);
}
</script>

<template>
  <div
    ref="label-container"
    :data-testid="'treeRow-' + actualItem.id"
    class="tree-item-label-container w-100"
  >
    <v-tooltip
      v-model="tooltipOpen"
      :disabled="tooltipDisabled"
      location="right"
      open-delay="400"
      close-delay="100"
      interactive
    >
      <template #activator="{ props: tooltipProps }">
        <span
          v-bind="tooltipProps"
          data-testid="treeItemLabel"
          class="tree-item-label"
          :class="{ 'inactive-item': actualItem.is_active === false }"
          @contextmenu.prevent.stop="emit('contextmenu', $event)"
          @mouseenter="emit('mouseenter')"
          @mouseleave="emit('mouseleave')"
        >
          {{ displayTitle }}
        </span>
      </template>

      <div class="d-flex flex-column ga-1">
        <span v-if="actualItem.geode_id" class="text-caption d-flex align-center">
          <strong class="mr-1">ID:</strong>
          <span data-testid="tooltipIdValue">{{ actualItem.geode_id }}</span>
          <CopyButton
            data-testid="copyIdBtn"
            :text="actualItem.geode_id"
            label="Copy ID"
            :icon-size="12"
            hide-tooltip
            density="compact"
            class="ml-1"
            style="width: 18px; height: 18px; min-width: 18px; min-height: 18px"
            @copied="notifyCopied('ID')"
          />
        </span>
        <span v-if="actualItem.title" class="text-caption d-flex align-center">
          <strong class="mr-1">Name:</strong>
          <span>{{ tooltipTitle }}</span>
          <CopyButton
            data-testid="copyNameBtn"
            :text="actualItem.title"
            label="Copy Name"
            :icon-size="12"
            hide-tooltip
            density="compact"
            class="ml-1"
            style="width: 18px; height: 18px; min-width: 18px; min-height: 18px"
            @copied="notifyCopied('Name')"
          />
        </span>
        <span v-if="showCrs" class="text-caption d-flex align-center">
          <strong class="mr-1">CRS:</strong>
          <span data-testid="tooltipCrsValue">{{ crsLabel }}</span>
          <v-btn
            v-if="crsStore.crsEditEnabled"
            data-testid="editCrsBtn"
            icon
            variant="text"
            density="compact"
            class="ml-1"
            style="width: 18px; height: 18px; min-width: 18px; min-height: 18px"
            @click.stop="crsStore.requestCrsEdit(actualItem.id, viewerId)"
          >
            <v-icon size="12">ph-pencil-simple</v-icon>
          </v-btn>
        </span>
        <span v-if="actualItem.is_active !== undefined" class="text-caption d-flex align-center">
          <strong class="mr-1">Status:</strong>
          <i class="ml-1">{{ actualItem.is_active ? "Active" : "Inactive" }}</i>
        </span>
        <ComponentRelations
          v-if="modelId && actualItem.geode_id"
          :model-id="modelId"
          :component-id="actualItem.geode_id"
        />
      </div>
    </v-tooltip>
    <v-badge
      v-if="isNew"
      data-testid="newDataDot"
      class="flex-shrink-0"
      color="accent"
      label="New"
      dot
      inline
    />
    <v-tooltip v-if="mismatched" location="right">
      <template #activator="{ props: warningProps }">
        <v-icon
          v-bind="warningProps"
          data-testid="crsMismatchIcon"
          icon="ph-warning"
          color="warning"
          size="14"
          class="ml-1 flex-shrink-0"
          :class="{ 'cursor-pointer': crsStore.crsEditEnabled }"
          @click.stop="editCrs"
        />
      </template>
      {{ mismatchTooltip }}
    </v-tooltip>
    <v-tooltip v-if="localCoordinates" location="right">
      <template #activator="{ props: localProps }">
        <v-icon
          v-bind="localProps"
          data-testid="localCoordinatesIcon"
          icon="ph-ruler"
          color="warning"
          size="14"
          class="ml-1 flex-shrink-0"
        />
      </template>
      Local coordinates (1D): this data has no 3D position
    </v-tooltip>
  </div>
</template>

<style scoped>
.tree-item-label-container {
  display: flex;
  align-items: center;
  min-width: 0;
  height: 100%;
  width: 100%;
}

.tree-item-label {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
  display: inline-flex;
  align-items: center;
  cursor: pointer;
  font-size: 0.8rem;
}

.inactive-item {
  opacity: 0.4;
  font-style: italic;
}
</style>
