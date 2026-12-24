<script setup lang="ts">
import { MODEL_SETTINGS } from "@ogw_front/utils/data_style_features";
import type { MenuItemIndex } from "@ogw_front/types/ui";
import ModelColor from "@ogw_front/assets/viewer_svgs/model_component_color.svg";
import type { ModelId } from "@ogw_front/types/identifiers";
import ModelStyleCard from "./ModelStyleCard.vue";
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
    data-testid="modelStyleMenu"
    :viewer-id="viewerId"
    :index="index"
    tooltip="Style options"
    :settings="MODEL_SETTINGS"
    :btnImage="ModelColor"
  >
    <template #options>
      <ModelStyleCard :viewer-id="viewerId" :data-id="dataId" />
    </template>
  </ViewerContextMenuItem>
</template>
