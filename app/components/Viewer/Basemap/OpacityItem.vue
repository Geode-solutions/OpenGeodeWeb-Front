<script setup lang="ts">
import type { MenuItemIndex, Tooltip } from "@ogw_front/types/ui";
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import ViewerContextMenuItem from "@ogw_front/components/Viewer/ContextMenu/ContextMenuItem.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

// The opacity of an online layer in percent, as its slider shows it
type LayerOpacityPercent = number;

interface Props {
  viewerId: ViewerId;
  index: MenuItemIndex;
  tooltip: Tooltip;
}
const { viewerId, index, tooltip } = defineProps<Props>();
const opacity = defineModel<Opacity>({ required: true });
const PERCENT = 100;
// The slider works in percent, the stores in 0..1
const opacityPercent = computed({
  get: () => Math.round(opacity.value * PERCENT),
  set: (value: LayerOpacityPercent) => {
    opacity.value = value / PERCENT;
  },
});
</script>

<template>
  <ViewerContextMenuItem
    :viewer-id="viewerId"
    :index="index"
    :tooltip="tooltip"
    btnIcon="ph-circle-half"
  >
    <template #options>
      <div class="d-flex align-center ga-2 px-1">
        <v-slider
          v-model="opacityPercent"
          data-testid="basemapOpacity"
          :min="10"
          :max="100"
          :step="5"
          density="compact"
          color="primary"
          hide-details
        />
        <span class="text-caption text-right" style="min-width: 4ch">{{ opacityPercent }}%</span>
      </div>
    </template>
  </ViewerContextMenuItem>
</template>
