<script setup lang="ts">
import type { BlockGeodeId, ModelId } from "@ogw_front/types/identifiers";
import type { CollectionComponent } from "@ogw_internal/stores/data/model/collections";
import type { NonEmptyArray } from "@ogw_front/utils/arrays";
import type { TabName } from "@ogw_front/types/ui";
import ViewerGenericModelBlockComponentOptions from "@ogw_front/components/Viewer/Generic/Model/BlockComponentOptions.vue";
import ViewerGenericModelBlocksTypeOptions from "@ogw_front/components/Viewer/Generic/Model/BlocksTypeOptions.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

interface Props {
  viewerId: ViewerId;
  modelId: ModelId;
  blockGeodeId: BlockGeodeId | undefined;
  targetBlockGeodeIds: NonEmptyArray<BlockGeodeId>;
  collections: CollectionComponent[] | undefined;
  activeTab: TabName | undefined;
}
const { viewerId, modelId, blockGeodeId, targetBlockGeodeIds, collections, activeTab } =
  defineProps<Props>();
</script>

<template>
  <ViewerGenericModelBlocksTypeOptions
    :viewer-id="viewerId"
    :modelId="modelId"
    :targetBlockGeodeIds="targetBlockGeodeIds"
    :collections="collections"
    :activeTab="activeTab"
  />
  <ViewerGenericModelBlockComponentOptions
    v-if="blockGeodeId"
    :viewer-id="viewerId"
    :modelId="modelId"
    :blockGeodeId="blockGeodeId"
    :activeTab="activeTab"
  />
</template>
