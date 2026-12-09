<script setup lang="ts">
import type { ModelId, SurfaceId } from "@ogw_front/types/identifiers";
import type { CollectionComponent } from "@ogw_internal/stores/data/model/collections";
import type { NonEmptyArray } from "@ogw_front/utils/arrays";
import type { TabName } from "@ogw_front/types/ui";
import ViewerGenericModelSurfaceComponentOptions from "@ogw_front/components/Viewer/Generic/Model/SurfaceComponentOptions.vue";
import ViewerGenericModelSurfacesTypeOptions from "@ogw_front/components/Viewer/Generic/Model/SurfacesTypeOptions.vue";

interface Props {
  modelId: ModelId;
  surfaceId: SurfaceId | undefined;
  targetSurfaceIds: NonEmptyArray<SurfaceId>;
  collections: CollectionComponent[] | undefined;
  activeTab: TabName | undefined;
}
const { modelId, surfaceId, targetSurfaceIds, collections, activeTab } = defineProps<Props>();
</script>

<template>
  <ViewerGenericModelSurfacesTypeOptions
    :modelId="modelId"
    :targetSurfaceIds="targetSurfaceIds"
    :collections="collections"
    :activeTab="activeTab"
  />
  <ViewerGenericModelSurfaceComponentOptions
    v-if="surfaceId"
    :modelId="modelId"
    :surfaceId="surfaceId"
    :activeTab="activeTab"
  />
</template>
