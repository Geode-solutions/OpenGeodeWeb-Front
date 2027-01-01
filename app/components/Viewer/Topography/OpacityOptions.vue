<script setup lang="ts">
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { MenuItemIndex } from "@ogw_front/types/ui";
import OpacityItem from "@ogw_front/components/Viewer/Basemap/OpacityItem.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useTopographyStore } from "@ogw_front/stores/topography";

interface Props {
  viewerId: ViewerId;
  dataId: DataId;
  index: MenuItemIndex;
}
const { viewerId, index } = defineProps<Props>();
const topographyStore = useTopographyStore();
</script>

<template>
  <OpacityItem
    data-testid="topographyOpacityMenu"
    :model-value="topographyStore.opacity"
    :viewer-id="viewerId"
    :index="index"
    :tooltip="$t('onlineData.opacity')"
    @update:model-value="topographyStore.setOpacity($event)"
  />
</template>
