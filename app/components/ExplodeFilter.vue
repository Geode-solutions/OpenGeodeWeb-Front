<script setup lang="ts">
import { EXPLODE_RANGE } from "@ogw_internal/stores/hybrid_viewer/filters_state";
import FactorFilterPanel from "@ogw_front/components/FactorFilterPanel.vue";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerId } from "@ogw_front/composables/viewer_id";

interface Props {
  escapeFunction: () => void;
}
const { escapeFunction } = defineProps<Props>();

const show = defineModel<boolean>("show", { default: false });
const viewerId = useViewerId();
const hybridViewerStore = useHybridViewerStore(viewerId);
</script>

<template>
  <FactorFilterPanel
    v-model:show="show"
    title="Exploded View"
    label="Explode Factor"
    test-id-prefix="explode"
    :filter="hybridViewerStore.explodeFilter"
    :apply-factor="hybridViewerStore.applyExplodeFilter"
    :factor-range="EXPLODE_RANGE"
    :escapeFunction="escapeFunction"
  />
</template>
