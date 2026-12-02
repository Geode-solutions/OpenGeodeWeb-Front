<script setup lang="ts">
import type {
  ClippingPlane,
  ClippingPlaneIndex,
} from "@ogw_front/composables/clipping_planes_widget_entries";
import {
  DEBOUNCE_DELAY,
  DEFAULT_NORMALS,
  DEFAULT_PLANE_OPACITY,
  getPlaneRgbaColor,
} from "@ogw_front/utils/clipping_planes";
import ClippingPlaneCard from "@ogw_front/components/ClippingPlaneCard.vue";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { DatasetOption } from "@ogw_front/types/props/components_tools";
import SliceCard from "@ogw_front/components/SliceCard.vue";
import ToolPanel from "@ogw_front/components/ToolPanel.vue";
import { useClippingPlanesWidget } from "@ogw_front/composables/clipping_planes_widget";
import { useClippingSlices } from "@ogw_front/composables/clipping_slices";
import { useDataStore } from "@ogw_front/stores/data";
import { useDebounceFn } from "@vueuse/core";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerId } from "@ogw_front/composables/viewer_id";
import { viewerItems } from "@ogw_front/composables/viewer_items";

interface Props {
  escapeFunction: () => void;
}
const { escapeFunction } = defineProps<Props>();
const show = defineModel<boolean>("show", { default: false });
const viewerId = useViewerId();
const hybridViewerStore = useHybridViewerStore(viewerId);
const targetAllVisible = ref<boolean>(true);
const selectedDatasetIds = ref<DataId[]>([]);
let lastItemId = 0;
function newItemId(): ClippingPlane["id"] {
  lastItemId += 1;
  return lastItemId;
}
function createPlane(origin: ClippingPlane["origin"], normal: number[]): ClippingPlane {
  return { id: newItemId(), origin, normal, opacity: DEFAULT_PLANE_OPACITY };
}
const planes = ref<ClippingPlane[]>([createPlane(undefined, [1, 0, 0])]);
const allItems = computed(() => viewerItems(viewerId, useDataStore().registeredItems));
const allIds = computed<DataId[]>(() => allItems.value.map((item) => item.data_id));
const targetIds = computed<DataId[]>(() =>
  targetAllVisible.value ? allIds.value : selectedDatasetIds.value,
);
watch(allIds, (shown) => {
  selectedDatasetIds.value = selectedDatasetIds.value.filter((dataId) => shown.includes(dataId));
});
const availableDatasets = computed<DatasetOption[]>(() =>
  allItems.value.map((item) => ({ title: item.name || item.data_id, value: item.data_id })),
);
const widgetContainer = useTemplateRef("widgetContainer");
let debouncedApply: ((...args: unknown[]) => void) | undefined = undefined;

const {
  getSceneCenter,
  syncWidgets,
  syncLocalCamera,
  cleanupLocalWidget,
  initLocalWidget,
  updateWidgetPlacement,
  isFromWidget,
  setFromWidget,
} = useClippingPlanesWidget({
  planes,
  targetAllVisible,
  selectedDatasetIds,
  allItems,
  hybridViewerStore,
  debouncedApply: (...args: unknown[]) => debouncedApply?.(...args),
});

function getUntargetedIds(): DataId[] {
  return allIds.value.filter((dataId) => !targetIds.value.includes(dataId));
}

const {
  sliceEnabled,
  slices,
  sliceMaxIndices,
  isAllGrid,
  isSliceActive,
  applySlices,
  addSlice,
  removeSlice,
  resetSlices,
  removeSlices,
} = useClippingSlices({ allItems, targetIds, getUntargetedIds, newItemId, hybridViewerStore });

async function applyClippingPlanes(): Promise<void> {
  if (allItems.value.length === 0) {
    return;
  }
  const center = getSceneCenter();
  const untargetedIds = getUntargetedIds();
  const planesData = planes.value.map((plane, index) => ({
    origin: (plane.origin || center).map(Number),
    normal: plane.normal.map(Number),
    color: getPlaneRgbaColor(index, plane.opacity),
  }));
  if (targetIds.value.length > 0) {
    await hybridViewerStore.setClippingPlanes(
      targetIds.value,
      isSliceActive.value ? [] : planesData,
    );
  }
  if (untargetedIds.length > 0) {
    await hybridViewerStore.setClippingPlanes(untargetedIds, []);
  }
}

async function applyAll(): Promise<void> {
  await applyClippingPlanes();
  await applySlices();
}

debouncedApply = useDebounceFn(() => applyClippingPlanes(), DEBOUNCE_DELAY);
const debouncedApplySlices = useDebounceFn(() => applySlices(), DEBOUNCE_DELAY);

function addPlane(): void {
  // In-bounds by the modulo: the fallbacks only satisfy noUncheckedIndexedAccess, never hit at runtime.
  const normal = DEFAULT_NORMALS[planes.value.length % DEFAULT_NORMALS.length] ??
    DEFAULT_NORMALS[0] ?? [1, 0, 0];
  planes.value.push(createPlane([...getSceneCenter()], normal));
}

function removePlane(index: ClippingPlaneIndex): void {
  planes.value.splice(index, 1);
}

function flipNormal(plane: ClippingPlane): void {
  plane.normal = plane.normal.map((component) => -component);
  syncWidgets();
  applyClippingPlanes();
}

async function resetClippingPlanes(): Promise<void> {
  setFromWidget(true);
  planes.value = [createPlane(undefined, [1, 0, 0])];
  resetSlices();
  updateWidgetPlacement({ isReset: true });
  setFromWidget(false);
  await applyAll();
}

async function removeClippingPlanes(): Promise<void> {
  await hybridViewerStore.setClippingPlanes(allIds.value, []);
  await removeSlices(allIds.value);
}

watch(widgetContainer, (container) => {
  if (container) {
    initLocalWidget(container.$el || container);
  }
});

watch(
  planes,
  () => {
    if (isFromWidget()) {
      return;
    }
    syncWidgets();
    debouncedApply();
  },
  { deep: true },
);

watch(show, (visible) => {
  if (visible) {
    updateWidgetPlacement({ isReset: true });
    applyAll();
  }
});

watch(
  [targetAllVisible, selectedDatasetIds],
  () => {
    if (show.value) {
      updateWidgetPlacement({ isReset: true });
      applyAll();
    }
  },
  { deep: true },
);

watch(sliceEnabled, () => {
  if (show.value) {
    applyAll();
  }
});

watch(
  slices,
  () => {
    if (show.value) {
      debouncedApplySlices();
    }
  },
  { deep: true },
);

watch(allItems, () => {
  if (show.value) {
    updateWidgetPlacement({ isReset: true });
    applyAll();
  }
});

watch(
  () => Object.values(hybridViewerStore.hybridDb).filter((entry) => entry && entry.actor).length,
  (actorCount) => {
    if (show.value && actorCount > 0) {
      updateWidgetPlacement({ isReset: true });
      applyAll();
    }
  },
);

watch(() => hybridViewerStore.camera_options, syncLocalCamera, { deep: true });

onBeforeUnmount(cleanupLocalWidget);
</script>

<template>
  <ToolPanel
    v-model="show"
    title="Clipping Planes"
    :width="360"
    :click-outside="false"
    :escapeFunction="escapeFunction"
  >
    <v-card-text class="pa-3 max-panel-height overflow-y-auto">
      <v-sheet
        v-show="!isSliceActive"
        ref="widgetContainer"
        height="180"
        color="transparent"
        class="rounded-lg mb-3 overflow-hidden"
      />
      <v-switch
        v-model="targetAllVisible"
        data-testid="targetAllVisibleSwitch"
        label="Apply to all visible datasets"
        color="primary"
        density="compact"
        hide-details
        class="mb-2 text-caption"
      />

      <v-select
        v-if="!targetAllVisible"
        v-model="selectedDatasetIds"
        data-testid="selectedDatasetsSelect"
        :items="availableDatasets"
        :item-props="() => ({ 'data-testid': 'selectedDatasetsOption' })"
        label="Select datasets"
        multiple
        chips
        closable-chips
        variant="outlined"
        density="compact"
        hide-details
        class="mb-3 text-caption"
      />

      <v-divider class="my-2" />

      <template v-if="isAllGrid">
        <v-switch
          v-model="sliceEnabled"
          data-testid="sliceSwitch"
          label="Slice"
          color="primary"
          density="compact"
          hide-details
          class="mb-2 text-caption"
        />
        <template v-if="sliceEnabled">
          <v-row align="center" justify="space-between" no-gutters class="mb-2">
            <v-col class="text-caption font-weight-bold">Slices ({{ slices.length }})</v-col>
            <v-col cols="auto">
              <v-btn
                data-testid="addSliceButton"
                size="x-small"
                variant="tonal"
                color="primary"
                icon="ph-plus"
                @click="addSlice"
              />
            </v-col>
          </v-row>
          <SliceCard
            v-for="(slice, idx) in slices"
            :key="slice.id"
            :slice="slice"
            :index="idx"
            :max-index="sliceMaxIndices[slice.axis]"
            @remove="removeSlice(idx)"
          />
        </template>
        <v-divider class="my-2" />
      </template>

      <template v-if="!isSliceActive">
        <v-row align="center" justify="space-between" no-gutters class="mb-2">
          <v-col class="text-caption font-weight-bold">Planes ({{ planes.length }})</v-col>
          <v-col cols="auto">
            <v-btn
              data-testid="addPlaneButton"
              size="x-small"
              variant="tonal"
              color="primary"
              icon="ph-plus"
              @click="addPlane"
            />
          </v-col>
        </v-row>

        <ClippingPlaneCard
          v-for="(plane, idx) in planes"
          :key="plane.id"
          :plane="plane"
          :index="idx"
          @remove="removePlane(idx)"
          @flip-normal="flipNormal(plane)"
        />
      </template>
    </v-card-text>

    <template #actions>
      <v-card-actions class="justify-space-between px-3 pb-3 pt-0">
        <v-btn
          data-testid="removeClippingPlanesButton"
          variant="text"
          size="small"
          color="error"
          class="text-caption text-none"
          @click="removeClippingPlanes"
        >
          Remove Clipping
        </v-btn>
        <v-btn
          data-testid="resetClippingPlanesButton"
          variant="tonal"
          size="small"
          color="secondary"
          class="text-caption text-none"
          @click="resetClippingPlanes"
        >
          Reset
        </v-btn>
      </v-card-actions>
    </template>
  </ToolPanel>
</template>

<style scoped>
.max-panel-height {
  max-height: 520px;
}
</style>
