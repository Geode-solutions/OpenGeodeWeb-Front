<script setup lang="ts">
import AddToProjectButton from "@ogw_front/components/Viewer/Topography/AddToProjectButton.vue";
import type { DisplayItem } from "@ogw_front/composables/virtual_tree";
import FeatureTooltip from "@ogw_front/components/FeatureTooltip.vue";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import type { GlobalObjectsTreeItem } from "@ogw_front/types/props/viewer/object_tree";
import { TOPOGRAPHY_ID } from "@ogw_front/utils/online_tree";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { isModel } from "@ogw_front/utils/viewer_object_type";
import { isOpenableObjectType } from "@ogw_front/utils/openable_objects";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

// The buttons at the end of a row of the objects tree
interface Props {
  viewerId: ViewerId;
  item: DisplayItem["raw"];
}
const { viewerId, item } = defineProps<Props>();

const treeviewStore = useTreeviewStore(viewerId);
const hybridViewerStore = useHybridViewerStore(viewerId);
</script>

<template>
  <AddToProjectButton v-if="item.id === TOPOGRAPHY_ID" />
  <template v-if="!isOpenableObjectType(item.geode_object_type) && !item.loading">
    <ViewerObjectTreeBaseFocusButton
      v-if="item.viewer_object_type"
      data-testid="focusObjectButton"
      @focus="hybridViewerStore.focusCameraOnObject(item.id as string)"
    />
    <v-btn
      v-if="isModel(item as unknown as GlobalObjectsTreeItem)"
      data-testid="expandModelComponentsButton"
      icon
      size="medium"
      style="height: 23px; width: 23px"
      class="ml-2"
      :variant="treeviewStore.viewColor(item.id as string) ? 'tonal' : 'text'"
      :color="treeviewStore.viewColor(item.id as string)"
      @click.stop="
        treeviewStore.displayAdditionalTree(
          item.id as string,
          item.title as string | undefined,
          item.geode_object_type as GeodeObjectType,
        )
      "
    >
      <v-icon size="18">ph-magnifying-glass-plus</v-icon>
      <FeatureTooltip
        feature="objectTree.components"
        icon="ph-magnifying-glass-plus"
        repeated
        location="top"
      />
    </v-btn>
  </template>
</template>
