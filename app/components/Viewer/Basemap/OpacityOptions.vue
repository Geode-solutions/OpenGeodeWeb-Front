<script setup lang="ts">
import type { MenuItemIndex, Tooltip } from "@ogw_front/types/ui";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import OpacityItem from "./OpacityItem.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { mapStyleOf } from "@ogw_front/utils/basemap_tree";
import { useBasemapStore } from "@ogw_front/stores/basemap";

interface Props {
  viewerId: ViewerId;
  dataId: DataId;
  index: MenuItemIndex;
  tooltip?: Tooltip;
}
const { viewerId, dataId, index, tooltip = "Opacity" } = defineProps<Props>();
const basemapStore = useBasemapStore();
const mapStyle = computed(() => mapStyleOf(dataId));
const opacity = computed({
  get: () => (mapStyle.value ? basemapStore.opacities[mapStyle.value] : 1),
  set: (value: Opacity) => {
    if (mapStyle.value) {
      void basemapStore.setOpacity(mapStyle.value, value);
    }
  },
});
</script>

<template>
  <OpacityItem
    v-model="opacity"
    data-testid="basemapOpacityMenu"
    :viewer-id="viewerId"
    :index="index"
    :tooltip="tooltip"
  />
</template>
