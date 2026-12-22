<script setup lang="ts">
import type { ComponentSize, CssColor, IconName, Tooltip } from "@ogw_front/types/ui";
import FeatureHint from "@ogw_front/components/Feature/Hint.vue";
import type { FeatureId } from "@ogw_front/types/features";

const DEFAULT_ICON_SIZE = 28;

interface Props {
  icon: IconName;
  tooltip?: Tooltip;
  // The feature the button runs: its name and description replace the tooltip
  feature?: FeatureId;
  color?: CssColor;
  size?: ComponentSize;
  density?: unknown;
  tooltipLocation: string;
  iconSize?: ComponentSize;
}
const {
  icon,
  tooltip = undefined,
  feature = undefined,
  color = undefined,
  size = undefined,
  density = "comfortable",
  tooltipLocation,
  iconSize = DEFAULT_ICON_SIZE,
} = defineProps<Props>();

interface Emits {
  click: [event: MouseEvent];
}
const emit = defineEmits<Emits>();
</script>

<template>
  <v-btn
    :color="color"
    :size="size"
    :density="density"
    v-tooltip:[tooltipLocation]="{ text: tooltip, disabled: !tooltip }"
    v-bind="$attrs"
    icon
    @click="emit('click', $event)"
  >
    <v-icon v-if="typeof icon === 'string' && icon.startsWith('ph-')" :size="iconSize">{{
      icon
    }}</v-icon>
    <v-img
      v-else
      :src="icon"
      :height="iconSize"
      :width="iconSize"
      class="d-flex justify-center align-center ogw-svg-icon"
    />
    <FeatureHint v-if="feature" :feature="feature" :location="tooltipLocation" />
  </v-btn>
</template>

<style scoped>
/* The viewer SVG icons are drawn in black; apps with a dark chrome can recolor them */
.ogw-svg-icon :deep(.v-img__img) {
  filter: var(--ogw-svg-icon-filter, none);
}
</style>
