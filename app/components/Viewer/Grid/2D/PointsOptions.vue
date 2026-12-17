<script setup lang="ts">
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import Grid2D_Points from "@ogw_front/assets/viewer_svgs/grid_2d_points.svg";
import type { MenuItemIndex } from "@ogw_front/types/ui";
import ViewerGenericMeshPointsOptions from "@ogw_front/components/Viewer/Generic/Mesh/PointsOptions.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

interface Props {
  viewerId: ViewerId;
  dataId: DataId;
  index: MenuItemIndex;
}
const { viewerId, dataId, index } = defineProps<Props>();
</script>

<template>
  <ViewerGenericMeshPointsOptions
    :viewer-id="viewerId"
    :data-id="dataId"
    :index="index"
    :btnImage="Grid2D_Points"
  />
</template>
