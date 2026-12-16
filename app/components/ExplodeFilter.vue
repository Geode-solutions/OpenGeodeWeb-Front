<script setup lang="ts">
import { EXPLODE_RANGE } from "@ogw_internal/stores/hybrid_viewer/filters_state";
import FactorFilterPanel from "@ogw_front/components/FactorFilterPanel.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

interface Props {
  viewerId: ViewerId;
  escapeFunction: () => void;
}
const { viewerId, escapeFunction } = defineProps<Props>();

const show = defineModel<boolean>("show", { default: false });
const hybridViewerStore = useHybridViewerStore(viewerId);
</script>

<template>
  <FactorFilterPanel
    v-model:show="show"
    :viewer-id="viewerId"
    title="Exploded View"
    test-id-prefix="explode"
    :filter="hybridViewerStore.explodeFilter"
    :apply-factor="hybridViewerStore.applyExplodeFilter"
    :factor-range="EXPLODE_RANGE"
    :escapeFunction="escapeFunction"
  />
</template>
