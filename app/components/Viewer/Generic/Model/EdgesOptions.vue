<script setup lang="ts">
import { EDGES_SETTINGS } from "@ogw_front/utils/data_style_features";
import type { MenuItemIndex } from "@ogw_front/types/ui";
import ModelEdgesCard from "./ModelEdgesCard.vue";
import type { ModelId } from "@ogw_front/types/identifiers";
import SurfaceEdges from "@ogw_front/assets/viewer_svgs/surface_edges.svg";
import ViewerContextMenuItem from "@ogw_front/components/Viewer/ContextMenu/ContextMenuItem.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

interface Props {
  viewerId: ViewerId;
  dataId: ModelId;
  index: MenuItemIndex;
}
const { viewerId, dataId, index } = defineProps<Props>();
</script>

<template>
  <ViewerContextMenuItem
    data-testid="modelEdgesMenu"
    :viewer-id="viewerId"
    :index="index"
    tooltip="Edges options"
    :settings="EDGES_SETTINGS"
    :btnImage="SurfaceEdges"
  >
    <template #options>
      <ModelEdgesCard :viewer-id="viewerId" :data-id="dataId" />
    </template>
  </ViewerContextMenuItem>
</template>
