<script setup lang="ts">
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { MenuItemIndex } from "@ogw_front/types/ui";
import ProviderList from "./ProviderList.vue";
import ViewerContextMenuItem from "@ogw_front/components/Viewer/ContextMenu/ContextMenuItem.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

interface Props {
  viewerId: ViewerId;
  dataId: DataId;
  index: MenuItemIndex;
}
const { viewerId, index } = defineProps<Props>();
</script>

<template>
  <ViewerContextMenuItem
    data-testid="topographyProvidersMenu"
    :viewer-id="viewerId"
    :index="index"
    :tooltip="$t('onlineData.providers')"
    btnIcon="ph-buildings"
  >
    <template #options>
      <ProviderList />
    </template>
  </ViewerContextMenuItem>
</template>
