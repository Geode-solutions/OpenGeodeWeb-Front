<script setup lang="ts">
import type {
  Threshold,
  ThresholdAttribute,
  ThresholdIndex,
} from "@ogw_internal/stores/hybrid_viewer/filters";
import type { AttributeSource } from "@ogw_front/utils/threshold";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { DatasetOption } from "@ogw_front/types/props/components_tools";
import ThresholdCard from "@ogw_front/components/ThresholdCard.vue";
import ToolPanel from "@ogw_front/components/ToolPanel.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { fetchSources } from "@ogw_front/utils/threshold_sources";
import { useDataStore } from "@ogw_front/stores/data";
import { useDebounceFn } from "@vueuse/core";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { viewerItems } from "@ogw_front/composables/viewer_items";

const DEBOUNCE_DELAY = 100;

interface Props {
  viewerId: ViewerId;
  escapeFunction: () => void;
}
const { viewerId, escapeFunction } = defineProps<Props>();

const show = defineModel<boolean>("show", { default: false });
const dataStore = useDataStore();
const hybridViewerStore = useHybridViewerStore(viewerId);
const selectedDatasetId = toRef(hybridViewerStore.thresholdFilter, "selectedDatasetId");
const sources = ref<AttributeSource[]>([]);
const thresholds = computed<Threshold[]>(() => {
  if (!selectedDatasetId.value) {
    return [];
  }
  return hybridViewerStore.getThresholds(selectedDatasetId.value);
});
const cards = useTemplateRef("cards");

const availableDatasets = computed<DatasetOption[]>(() =>
  viewerItems(viewerId, dataStore.items).map((item) => ({
    title: item.name || item.data_id,
    value: item.data_id,
  })),
);

watch(availableDatasets, (datasets) => {
  if (!datasets.some((dataset) => dataset.value === selectedDatasetId.value)) {
    selectedDatasetId.value = undefined;
  }
});

const debouncedApply = useDebounceFn(
  () => hybridViewerStore.applyThresholdFilter(),
  DEBOUNCE_DELAY,
);

function addThreshold(): void {
  if (selectedDatasetId.value) {
    hybridViewerStore.addThreshold(selectedDatasetId.value);
  }
}

function removeThreshold(index: ThresholdIndex): void {
  if (selectedDatasetId.value) {
    hybridViewerStore.removeThreshold(selectedDatasetId.value, index);
  }
}

async function clearThresholds(dataId: DataId): Promise<void> {
  hybridViewerStore.removeThresholds(dataId);
  await hybridViewerStore.setThreshold([dataId], []);
}

async function resetRanges(): Promise<void> {
  await Promise.all((cards.value ?? []).map((card) => card?.resetRange()));
}

async function removeThresholds(): Promise<void> {
  if (selectedDatasetId.value) {
    await clearThresholds(selectedDatasetId.value);
    hybridViewerStore.addThreshold(selectedDatasetId.value);
  }
}

// Immediate: the selected dataset may be the one of a duplicated viewer, selected before the panel exists
watch(
  selectedDatasetId,
  async (dataId, previousId) => {
    if (previousId) {
      await clearThresholds(previousId);
    }
    if (dataId) {
      sources.value = await fetchSources(dataStore, dataId);
    } else {
      sources.value = [];
    }
    if (dataId && hybridViewerStore.getThresholds(dataId).length === 0) {
      hybridViewerStore.addThreshold(dataId);
    }
  },
  { immediate: true },
);

// Only the thresholds edited in the panel are applied: those of a project are applied by the viewer
watch(
  thresholds,
  () => {
    if (show.value) {
      debouncedApply();
    }
  },
  { deep: true },
);

watch(show, (visible) => {
  if (visible) {
    hybridViewerStore.applyThresholdFilter();
  }
});
</script>

<template>
  <ToolPanel
    v-model="show"
    data-testid="thresholdFilterPanel"
    title="Threshold Filter"
    :width="340"
    :click-outside="false"
    :escapeFunction="escapeFunction"
  >
    <v-card-text class="pa-3 max-panel-height overflow-y-auto overflow-x-hidden">
      <v-select
        v-model="selectedDatasetId"
        data-testid="thresholdDatasetSelect"
        :items="availableDatasets"
        label="Select a dataset"
        variant="outlined"
        density="compact"
        hide-details
        class="mb-3 text-caption"
      />

      <template v-if="selectedDatasetId">
        <v-divider class="my-2" />
        <v-row align="center" justify="space-between" no-gutters class="mb-2">
          <v-col class="text-caption font-weight-bold">Thresholds ({{ thresholds.length }})</v-col>
          <v-col cols="auto">
            <v-btn
              data-testid="addThresholdButton"
              size="x-small"
              variant="tonal"
              color="primary"
              icon="ph-plus"
              @click="addThreshold"
            />
          </v-col>
        </v-row>

        <ThresholdCard
          v-for="(threshold, idx) in thresholds"
          :key="threshold.id"
          ref="cards"
          :viewer-id="viewerId"
          :threshold="threshold"
          :dataset-id="selectedDatasetId"
          :sources="sources"
          :index="idx"
          @remove="removeThreshold(idx)"
        />
      </template>
    </v-card-text>

    <template #actions>
      <v-card-actions class="justify-space-between px-3 pb-3 pt-0">
        <v-btn
          data-testid="removeThresholdButton"
          variant="text"
          size="small"
          color="error"
          class="text-caption text-none"
          @click="removeThresholds"
        >
          Remove all thresholds
        </v-btn>
        <v-btn
          data-testid="resetThresholdButton"
          variant="tonal"
          size="small"
          color="secondary"
          class="text-caption text-none"
          @click="resetRanges"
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
