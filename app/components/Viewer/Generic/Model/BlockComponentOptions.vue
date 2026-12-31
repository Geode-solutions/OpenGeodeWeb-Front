<script setup lang="ts">
import type { BlockGeodeId, ModelId } from "@ogw_front/types/identifiers";
import type { ColorRGBA, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { ColoringType } from "@ogw_front/types/attribute";
import { MODEL_BLOCK_COLORING } from "@ogw_front/utils/model_component_coloring";
import type { NonEmptyArray } from "@ogw_front/utils/arrays";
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
  blockGeodeId: BlockGeodeId;
  activeTab: TabName | undefined;
}
const { viewerId, modelId, blockGeodeId, activeTab } = defineProps<Props>();

const dataStyleStore = useDataStyleStore(viewerId);
const hybridViewerStore = useHybridViewerStore(viewerId);

const blockComponentIds = computed<NonEmptyArray<BlockGeodeId>>(() => [blockGeodeId]);

const blockVisibility = computed<Visibility | undefined>({
  get: () =>
    dataStyleStore.modelBlockRemoteVisibility(modelId, blockGeodeId) as boolean | undefined,
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await dataStyleStore.setModelBlocksRemoteVisibility(modelId, [blockGeodeId], newValue);
    hybridViewerStore.remoteRender();
  },
});

const blockColor = computed<ColorRGBA | undefined>({
  get: () => dataStyleStore.modelBlockRemoteColor(modelId, blockGeodeId) as ColorRGBA | undefined,
  set: async (color) => {
    await dataStyleStore.setModelBlocksRemoteColor(modelId, [blockGeodeId], color);
    hybridViewerStore.remoteRender();
  },
});

const blockActiveColoring = computed<ColoringType | undefined>({
  get: () =>
    dataStyleStore.modelBlockRemoteActiveColoring(modelId, blockGeodeId) as
      | ColoringType
      | undefined,
  set: async (coloringType) => {
    if (typeof coloringType !== "string") {
      return;
    }
    await dataStyleStore.setModelBlocksRemoteActiveColoring(modelId, [blockGeodeId], coloringType);
    hybridViewerStore.remoteRender();
  },
});

// Individual Attributes
const target = {
  modelId: (): ModelId => modelId,
  componentIds: (): NonEmptyArray<BlockGeodeId> => blockComponentIds.value,
  referenceId: (): BlockGeodeId => blockGeodeId,
};
const vertexAttribute = useComponentsAttributeStyle(viewerId, target, {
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
const polyhedronAttribute = useComponentsAttributeStyle(viewerId, target, {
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
  <div v-show="!activeTab || activeTab === 'component'" data-testid="modelComponentOptions">
    <VisibilitySwitch feature="dataStyle.visibility.component" v-model="blockVisibility" />
    <ViewerOptionsColoringTypeSelector
      feature="dataStyle.coloring.component"
      :data-id="modelId"
      :componentIds="blockComponentIds"
      v-model:coloring_style_key="blockActiveColoring"
      v-model:color="blockColor"
      v-model:vertex_attribute_name="vertexAttribute.name"
      v-model:vertex_attribute_item="vertexAttribute.item"
      v-model:vertex_attribute_range="vertexAttribute.range"
      v-model:vertex_attribute_color_map="vertexAttribute.colorMap"
      v-model:vertex_attribute_no_data_color="vertexAttribute.noDataColor"
      v-model:vertex_attribute_time_step="vertexAttribute.timeStep"
      v-model:polyhedron_attribute_name="polyhedronAttribute.name"
      v-model:polyhedron_attribute_item="polyhedronAttribute.item"
      v-model:polyhedron_attribute_range="polyhedronAttribute.range"
      v-model:polyhedron_attribute_color_map="polyhedronAttribute.colorMap"
      v-model:polyhedron_attribute_no_data_color="polyhedronAttribute.noDataColor"
      v-model:polyhedron_attribute_time_step="polyhedronAttribute.timeStep"
      :capabilities="MODEL_BLOCK_COLORING.capabilities"
      :schemas="MODEL_BLOCK_COLORING.schemas"
      :allowRandom="true"
    />
  </div>
</template>
