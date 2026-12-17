<script setup lang="ts">
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import Grid2D_Edges from "@ogw_front/assets/viewer_svgs/grid_2d_edges.svg";
import type { MenuItemIndex } from "@ogw_front/types/ui";
import ViewerGenericMeshEdgesOptions from "@ogw_front/components/Viewer/Generic/Mesh/EdgesOptions.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

interface Props {
  viewerId: ViewerId;
  dataId: DataId;
  index: MenuItemIndex;
}
const { viewerId, dataId, index } = defineProps<Props>();
</script>

<template>
  <ViewerGenericMeshEdgesOptions
    :viewer-id="viewerId"
    :data-id="dataId"
    :index="index"
    :btnImage="Grid2D_Edges"
    :capabilities="{ edge: { available: false } }"
  />
</template>
