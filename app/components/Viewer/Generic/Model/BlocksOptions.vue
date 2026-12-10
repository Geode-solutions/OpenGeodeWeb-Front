<script setup lang="ts">
import type { BlockId, ModelId } from "@ogw_front/types/identifiers";
import type { CollectionComponent } from "@ogw_internal/stores/data/model/collections";
import type { NonEmptyArray } from "@ogw_front/utils/arrays";
import type { TabName } from "@ogw_front/types/ui";
import ViewerGenericModelBlockComponentOptions from "@ogw_front/components/Viewer/Generic/Model/BlockComponentOptions.vue";
import ViewerGenericModelBlocksTypeOptions from "@ogw_front/components/Viewer/Generic/Model/BlocksTypeOptions.vue";

interface Props {
  modelId: ModelId;
  blockId: BlockId | undefined;
  targetBlockIds: NonEmptyArray<BlockId>;
  collections: CollectionComponent[] | undefined;
  activeTab: TabName | undefined;
}
const { modelId, blockId, targetBlockIds, collections, activeTab } = defineProps<Props>();
</script>

<template>
  <ViewerGenericModelBlocksTypeOptions
    :modelId="modelId"
    :targetBlockIds="targetBlockIds"
    :collections="collections"
    :activeTab="activeTab"
  />
  <ViewerGenericModelBlockComponentOptions
    v-if="blockId"
    :modelId="modelId"
    :blockId="blockId"
    :activeTab="activeTab"
  />
</template>
