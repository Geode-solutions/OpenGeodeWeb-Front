<script setup lang="ts">
import type { BlockGeodeId, ModelId } from "@ogw_front/types/identifiers";
import type { ColorRGBA, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { type NonEmptyArray, isNonEmpty } from "@ogw_front/utils/arrays";
import type { CollectionComponent } from "@ogw_internal/stores/data/model/collections";
import type { ColoringType } from "@ogw_front/types/attribute";
import { MODEL_BLOCK_COLORING } from "@ogw_front/utils/model_component_coloring";
import type { TabName } from "@ogw_front/types/ui";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import ViewerOptionsColoringTypeSelector from "@ogw_front/components/Viewer/Options/ColoringTypeSelector.vue";
import VisibilitySwitch from "@ogw_front/components/Viewer/Options/VisibilitySwitch.vue";
import { useComponentsAttributeStyle } from "@ogw_front/composables/components_attribute_style";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

interface Props {
  viewerId: ViewerId;
  modelId: ModelId;
  targetBlockGeodeIds: NonEmptyArray<BlockGeodeId>;
  collections: CollectionComponent[] | undefined;
  activeTab: TabName | undefined;
}
const { viewerId, modelId, targetBlockGeodeIds, collections, activeTab } = defineProps<Props>();

const dataStyleStore = useDataStyleStore(viewerId);
const hybridViewerStore = useHybridViewerStore(viewerId);

const referenceBlockGeodeId = computed<BlockGeodeId | undefined>(() =>
  collections ? targetBlockGeodeIds[0] : undefined,
);

// Visibility
const blocksVisibility = computed<Visibility>({
  get: () => {
    if (collections) {
      return targetBlockGeodeIds.every((id) =>
        dataStyleStore.modelBlockRemoteVisibility(modelId, id),
      );
    }
    return dataStyleStore.modelComponentTypeRemoteVisibility(modelId, "Block");
  },
  set: async (newValue) => {
    await dataStyleStore.setModelBlocksRemoteVisibility(modelId, targetBlockGeodeIds, newValue);
    hybridViewerStore.remoteRender();
  },
});

// Color
const blocksColor = computed<ColorRGBA | undefined>({
  get: () =>
    dataStyleStore.modelBlockRemoteColor(modelId, referenceBlockGeodeId.value) as
      | ColorRGBA
      | undefined,
  set: async (color) => {
    await dataStyleStore.setModelBlocksRemoteColor(modelId, targetBlockGeodeIds, color);
    hybridViewerStore.remoteRender();
  },
});

const blocksActiveColoring = computed<ColoringType | undefined>({
  get: () =>
    dataStyleStore.modelBlockRemoteActiveColoring(modelId, referenceBlockGeodeId.value) as
      | ColoringType
      | undefined,
  set: async (coloringType) => {
    if (typeof coloringType !== "string") {
      return;
    }
    if (collections && coloringType === "random") {
      await Promise.all(
        collections.map((collection) => {
          const childIds = collection.children.map((child) => child.id);
          if (!isNonEmpty(childIds)) {
            return undefined;
          }
          return dataStyleStore.setModelBlocksRemoteActiveColoring(
            modelId,
            childIds,
            coloringType,
            collection.id,
          );
        }),
      );
    } else {
      await dataStyleStore.setModelBlocksRemoteActiveColoring(
        modelId,
        targetBlockGeodeIds,
        coloringType,
      );
    }
    hybridViewerStore.remoteRender();
  },
});

// Group Attributes
const target = {
  modelId: (): ModelId => modelId,
  componentIds: (): NonEmptyArray<BlockGeodeId> => targetBlockGeodeIds,
  referenceId: referenceBlockGeodeId,
};
const blocksVertexAttribute = useComponentsAttributeStyle(viewerId, target, {
  name: dataStyleStore.modelBlocksRemoteVertexAttributeName,
  setName: dataStyleStore.setModelBlocksRemoteVertexAttributeName,
  timeStep: dataStyleStore.modelBlocksRemoteVertexAttributeTimeStep,
  setTimeStep: dataStyleStore.setModelBlocksRemoteVertexAttributeTimeStep,
  item: dataStyleStore.modelBlocksRemoteVertexAttributeItem,
  setItem: dataStyleStore.setModelBlocksRemoteVertexAttributeItem,
  range: dataStyleStore.modelBlocksRemoteVertexAttributeRange,
  setRange: dataStyleStore.setModelBlocksRemoteVertexAttributeRange,
  colorMap: dataStyleStore.modelBlocksRemoteVertexAttributeColorMap,
  setColorMap: dataStyleStore.setModelBlocksRemoteVertexAttributeColorMap,
  noDataColor: dataStyleStore.modelBlocksRemoteVertexAttributeNoDataColor,
  setNoDataColor: dataStyleStore.setModelBlocksRemoteVertexAttributeNoDataColor,
});
const blocksPolyhedronAttribute = useComponentsAttributeStyle(viewerId, target, {
  name: dataStyleStore.modelBlocksRemotePolyhedronAttributeName,
  setName: dataStyleStore.setModelBlocksRemotePolyhedronAttributeName,
  timeStep: dataStyleStore.modelBlocksRemotePolyhedronAttributeTimeStep,
  setTimeStep: dataStyleStore.setModelBlocksRemotePolyhedronAttributeTimeStep,
  item: dataStyleStore.modelBlocksRemotePolyhedronAttributeItem,
  setItem: dataStyleStore.setModelBlocksRemotePolyhedronAttributeItem,
  range: dataStyleStore.modelBlocksRemotePolyhedronAttributeRange,
  setRange: dataStyleStore.setModelBlocksRemotePolyhedronAttributeRange,
  colorMap: dataStyleStore.modelBlocksRemotePolyhedronAttributeColorMap,
  setColorMap: dataStyleStore.setModelBlocksRemotePolyhedronAttributeColorMap,
  noDataColor: dataStyleStore.modelBlocksRemotePolyhedronAttributeNoDataColor,
  setNoDataColor: dataStyleStore.setModelBlocksRemotePolyhedronAttributeNoDataColor,
});
</script>

<template>
  <div v-show="!activeTab || activeTab === 'type'" data-testid="modelComponentTypeOptions">
    <VisibilitySwitch
      feature="dataStyle.visibility.type"
      data-testid="modelBlocksVisibilitySwitch"
      v-model="blocksVisibility"
    />
    <ViewerOptionsColoringTypeSelector
      feature="dataStyle.coloring.type"
      :data-id="modelId"
      :componentIds="targetBlockGeodeIds"
      v-model:coloring_style_key="blocksActiveColoring"
      v-model:color="blocksColor"
      v-model:vertex_attribute_name="blocksVertexAttribute.name"
      v-model:vertex_attribute_item="blocksVertexAttribute.item"
      v-model:vertex_attribute_range="blocksVertexAttribute.range"
      v-model:vertex_attribute_color_map="blocksVertexAttribute.colorMap"
      v-model:vertex_attribute_no_data_color="blocksVertexAttribute.noDataColor"
      v-model:vertex_attribute_time_step="blocksVertexAttribute.timeStep"
      v-model:polyhedron_attribute_name="blocksPolyhedronAttribute.name"
      v-model:polyhedron_attribute_item="blocksPolyhedronAttribute.item"
      v-model:polyhedron_attribute_range="blocksPolyhedronAttribute.range"
      v-model:polyhedron_attribute_color_map="blocksPolyhedronAttribute.colorMap"
      v-model:polyhedron_attribute_no_data_color="blocksPolyhedronAttribute.noDataColor"
      v-model:polyhedron_attribute_time_step="blocksPolyhedronAttribute.timeStep"
      :capabilities="MODEL_BLOCK_COLORING.capabilities"
      :schemas="MODEL_BLOCK_COLORING.schemas"
      :allowRandom="true"
    />
  </div>
</template>
