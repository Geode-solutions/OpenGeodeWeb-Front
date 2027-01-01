<script setup lang="ts">
import {
  TOPOGRAPHY_RESOLUTIONS,
  type TopographyResolution,
  useTopographyStore,
} from "@ogw_front/stores/topography";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { MenuItemIndex } from "@ogw_front/types/ui";
import ViewerContextMenuItem from "@ogw_front/components/Viewer/ContextMenu/ContextMenuItem.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

interface Props {
  viewerId: ViewerId;
  dataId: DataId;
  index: MenuItemIndex;
}
const { viewerId, index } = defineProps<Props>();
const topographyStore = useTopographyStore();

function chooseResolution(resolution: TopographyResolution | null): void {
  if (resolution !== null) {
    void topographyStore.setMaxSide(resolution);
  }
}
</script>

<template>
  <ViewerContextMenuItem
    data-testid="topographyResolutionMenu"
    :viewer-id="viewerId"
    :index="index"
    :tooltip="$t('onlineData.resolution')"
    btnIcon="ph-grid-nine"
  >
    <template #options>
      <p class="text-caption text-medium-emphasis mb-2">{{ $t("onlineData.resolutionHint") }}</p>
      <v-radio-group
        :model-value="topographyStore.maxSide"
        density="compact"
        hide-details
        @update:model-value="chooseResolution"
      >
        <v-radio
          v-for="resolution in TOPOGRAPHY_RESOLUTIONS"
          :key="resolution"
          :data-testid="`topographyResolution${resolution}`"
          :value="resolution"
          :label="$t('onlineData.points', { count: resolution })"
        />
      </v-radio-group>
    </template>
  </ViewerContextMenuItem>
</template>
