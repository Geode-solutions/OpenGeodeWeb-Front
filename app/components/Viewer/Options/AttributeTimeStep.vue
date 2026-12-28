<script setup lang="ts">
import type { AttributeTimeStep, AttributeTimeValue } from "@ogw_front/types/attribute";
import FeatureTooltip from "@ogw_front/components/FeatureTooltip.vue";
import TimeStepSlider from "@ogw_front/components/Viewer/Options/TimeStepSlider.vue";

const timeStep = defineModel<AttributeTimeStep>();

interface Props {
  timeSteps: AttributeTimeValue[];
}
const { timeSteps } = defineProps<Props>();
</script>

<template>
  <div v-if="timeSteps.length > 1" class="position-relative rounded">
    <TimeStepSlider v-model="timeStep" :time-steps="timeSteps" />
    <FeatureTooltip feature="dataStyle.coloring.timeStep" icon="ph-clock" />
  </div>
</template>
