<script setup lang="ts">
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { MenuItemIndex } from "@ogw_front/types/ui";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import ViewerSpecificPolygonsOptions from "@ogw_front/components/Viewer/Surface/PolygonsOptions.vue";

interface Props {
  viewerId: ViewerId;
  dataId: DataId;
  index: MenuItemIndex;
}
const { viewerId, dataId, index } = defineProps<Props>();
</script>

<template>
  <ViewerSpecificPolygonsOptions
    :viewer-id="viewerId"
    :data-id="dataId"
    :index="index"
    tooltip="Triangles options"
  />
</template>
