<script setup lang="ts">
import type {
  AttributeRangeMaximum,
  AttributeRangeMinimum,
} from "@geode/opengeodeweb-viewer/schema_types";
import type { AttributeColorMap } from "@ogw_front/types/attribute";
import AttributeRangeSelector from "./AttributeRangeSelector.vue";
import ColorMapPicker from "./ColorMapPicker.vue";
import FeatureTooltip from "@ogw_front/components/FeatureTooltip.vue";

interface Emits {
  reset: [];
}
const emit = defineEmits<Emits>();

interface Props {
  hideRange: boolean;
}
const { hideRange } = defineProps<Props>();

const minimum = defineModel<AttributeRangeMinimum>("minimum");
const maximum = defineModel<AttributeRangeMaximum>("maximum");
const colorMap = defineModel<AttributeColorMap>("colorMap");
</script>

<template>
  <div class="attribute-colorbar mt-3">
    <ColorMapPicker
      v-model:selected-preset-name="colorMap"
      :min="minimum ?? 0"
      :max="maximum ?? 0"
    />
    <div v-if="!hideRange" class="position-relative rounded mt-2">
      <AttributeRangeSelector
        v-model:minimum="minimum"
        v-model:maximum="maximum"
        @reset="emit('reset')"
      />
      <FeatureTooltip feature="dataStyle.coloring.range" icon="ph-arrows-horizontal" />
    </div>
  </div>
</template>

<style scoped>
.attribute-colorbar {
  width: 100%;
}
</style>
