<script setup lang="ts">
import ActionButton from "@ogw_front/components/ActionButton.vue";
import type { CameraOptionAction } from "@ogw_front/composables/view_toolbar_tool_options";
import InfoTooltip from "@ogw_front/components/InfoTooltip.vue";

interface Props {
  option: CameraOptionAction;
  tooltipLocation?: string;
}
const { option, tooltipLocation = "left" } = defineProps<Props>();
</script>

<template>
  <ActionButton
    :data-testid="option.testId"
    :icon="option.icon"
    :feature="option.feature"
    :color="option.color"
    :aria-pressed="option.pressed"
    :icon-size="option.iconSize"
    :tooltip-location="tooltipLocation"
  >
    <InfoTooltip
      v-if="option.opens"
      :text="option.title ?? ''"
      :opens="option.opens"
      :location="tooltipLocation"
    />
  </ActionButton>
</template>
