<script setup lang="ts">
import type { DisplayText, FilterFactor } from "@ogw_front/types/ui";
import FactorFilterPanel from "@ogw_front/components/FactorFilterPanel.vue";
import { SHRINK_RANGE } from "@ogw_internal/stores/hybrid_viewer/filters_state";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

const PERCENT = 100;

interface Props {
  viewerId: ViewerId;
  escapeFunction: () => void;
}
const { viewerId, escapeFunction } = defineProps<Props>();

const show = defineModel<boolean>("show", { default: false });
const hybridViewerStore = useHybridViewerStore(viewerId);

function formatShrinkFactor(value: FilterFactor): DisplayText {
  return `${(value * PERCENT).toFixed(0)}% (${value.toFixed(2)})`;
}
</script>

<template>
  <FactorFilterPanel
    v-model:show="show"
    :viewer-id="viewerId"
    title="Shrink Filter"
    test-id-prefix="shrink"
    :filter="hybridViewerStore.shrinkFilter"
    :apply-factor="hybridViewerStore.applyShrinkFilter"
    :factor-range="SHRINK_RANGE"
    :format-value="formatShrinkFactor"
    :escapeFunction="escapeFunction"
  />
</template>
