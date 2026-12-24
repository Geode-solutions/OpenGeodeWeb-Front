<script setup lang="ts">
import type { MenuItemIndex } from "@ogw_front/types/ui";
import type { ModelId } from "@ogw_front/types/identifiers";
import ModelPointsCard from "./ModelPointsCard.vue";
import { POINTS_SETTINGS } from "@ogw_front/utils/data_style_features";
import SurfacePoints from "@ogw_front/assets/viewer_svgs/surface_points.svg";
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
    data-testid="modelPointsMenu"
    :viewer-id="viewerId"
    :index="index"
    tooltip="Points options"
    :settings="POINTS_SETTINGS"
    :btnImage="SurfacePoints"
  >
    <template #options>
      <ModelPointsCard :viewer-id="viewerId" :data-id="dataId" />
    </template>
  </ViewerContextMenuItem>
</template>
