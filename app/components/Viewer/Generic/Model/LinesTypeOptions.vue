<script setup lang="ts">
import type { ColorRGBA, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { LineId, ModelId } from "@ogw_front/types/identifiers";
import { type NonEmptyArray, isNonEmpty } from "@ogw_front/utils/arrays";
import type { CollectionComponent } from "@ogw_internal/stores/data/model/collections";
import type { ColoringType } from "@ogw_front/types/attribute";
import { MODEL_LINE_COLORING } from "@ogw_front/utils/model_component_coloring";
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
  targetLineIds: NonEmptyArray<LineId>;
  collections: CollectionComponent[] | undefined;
  activeTab: TabName | undefined;
}
const { viewerId, modelId, targetLineIds, collections, activeTab } = defineProps<Props>();

const dataStyleStore = useDataStyleStore(viewerId);
const hybridViewerStore = useHybridViewerStore(viewerId);

const referenceLineId = computed<LineId | undefined>(() =>
  collections ? targetLineIds[0] : undefined,
);

// Visibility
const linesVisibility = computed<Visibility>({
  get: () => {
    if (collections) {
      return targetLineIds.every((id) => dataStyleStore.modelLineRemoteVisibility(modelId, id));
    }
    return dataStyleStore.modelComponentTypeRemoteVisibility(modelId, "Line");
  },
  set: async (newValue) => {
    await dataStyleStore.setModelLinesRemoteVisibility(modelId, targetLineIds, newValue);
    hybridViewerStore.remoteRender();
  },
});

// Color
const linesColor = computed<ColorRGBA | undefined>({
  get: () =>
    dataStyleStore.modelLineRemoteColor(modelId, referenceLineId.value) as ColorRGBA | undefined,
  set: async (color) => {
    await dataStyleStore.setModelLinesRemoteColor(modelId, targetLineIds, color);
    hybridViewerStore.remoteRender();
  },
});

const linesActiveColoring = computed<ColoringType | undefined>({
  get: () =>
    dataStyleStore.modelLineRemoteActiveColoring(modelId, referenceLineId.value) as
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
          return dataStyleStore.setModelLinesRemoteActiveColoring(
            modelId,
            childIds,
            coloringType,
            collection.id,
          );
        }),
      );
    } else {
      await dataStyleStore.setModelLinesRemoteActiveColoring(modelId, targetLineIds, coloringType);
    }
    hybridViewerStore.remoteRender();
  },
});

// Group Attributes
const target = {
  modelId: (): ModelId => modelId,
  componentIds: (): NonEmptyArray<LineId> => targetLineIds,
  referenceId: referenceLineId,
};
const linesVertexAttribute = useComponentsAttributeStyle(viewerId, target, {
  name: dataStyleStore.modelLinesRemoteVertexAttributeName,
  setName: dataStyleStore.setModelLinesRemoteVertexAttributeName,
  timeStep: dataStyleStore.modelLinesRemoteVertexAttributeTimeStep,
  setTimeStep: dataStyleStore.setModelLinesRemoteVertexAttributeTimeStep,
  item: dataStyleStore.modelLinesRemoteVertexAttributeItem,
  setItem: dataStyleStore.setModelLinesRemoteVertexAttributeItem,
  range: dataStyleStore.modelLinesRemoteVertexAttributeRange,
  setRange: dataStyleStore.setModelLinesRemoteVertexAttributeRange,
  colorMap: dataStyleStore.modelLinesRemoteVertexAttributeColorMap,
  setColorMap: dataStyleStore.setModelLinesRemoteVertexAttributeColorMap,
  noDataColor: dataStyleStore.modelLinesRemoteVertexAttributeNoDataColor,
  setNoDataColor: dataStyleStore.setModelLinesRemoteVertexAttributeNoDataColor,
});
const linesEdgeAttribute = useComponentsAttributeStyle(viewerId, target, {
  name: dataStyleStore.modelLinesRemoteEdgeAttributeName,
  setName: dataStyleStore.setModelLinesRemoteEdgeAttributeName,
  timeStep: dataStyleStore.modelLinesRemoteEdgeAttributeTimeStep,
  setTimeStep: dataStyleStore.setModelLinesRemoteEdgeAttributeTimeStep,
  item: dataStyleStore.modelLinesRemoteEdgeAttributeItem,
  setItem: dataStyleStore.setModelLinesRemoteEdgeAttributeItem,
  range: dataStyleStore.modelLinesRemoteEdgeAttributeRange,
  setRange: dataStyleStore.setModelLinesRemoteEdgeAttributeRange,
  colorMap: dataStyleStore.modelLinesRemoteEdgeAttributeColorMap,
  setColorMap: dataStyleStore.setModelLinesRemoteEdgeAttributeColorMap,
  noDataColor: dataStyleStore.modelLinesRemoteEdgeAttributeNoDataColor,
  setNoDataColor: dataStyleStore.setModelLinesRemoteEdgeAttributeNoDataColor,
});

const { capabilities, schemas: attributeSchemas } = MODEL_LINE_COLORING;
</script>

<template>
  <div v-show="!activeTab || activeTab === 'type'" data-testid="modelComponentTypeOptions">
    <VisibilitySwitch
      feature="dataStyle.visibility.type"
      data-testid="modelLinesVisibilitySwitch"
      v-model="linesVisibility"
    />
    <ViewerOptionsColoringTypeSelector
      feature="dataStyle.coloring.type"
      :data-id="modelId"
      :componentIds="targetLineIds"
      v-model:coloring_style_key="linesActiveColoring"
      v-model:color="linesColor"
      v-model:vertex_attribute_name="linesVertexAttribute.name"
      v-model:vertex_attribute_item="linesVertexAttribute.item"
      v-model:vertex_attribute_range="linesVertexAttribute.range"
      v-model:vertex_attribute_color_map="linesVertexAttribute.colorMap"
      v-model:vertex_attribute_no_data_color="linesVertexAttribute.noDataColor"
      v-model:vertex_attribute_time_step="linesVertexAttribute.timeStep"
      v-model:edge_attribute_name="linesEdgeAttribute.name"
      v-model:edge_attribute_item="linesEdgeAttribute.item"
      v-model:edge_attribute_range="linesEdgeAttribute.range"
      v-model:edge_attribute_color_map="linesEdgeAttribute.colorMap"
      v-model:edge_attribute_no_data_color="linesEdgeAttribute.noDataColor"
      v-model:edge_attribute_time_step="linesEdgeAttribute.timeStep"
      :capabilities="capabilities"
      :schemas="attributeSchemas"
      :allowRandom="true"
    />
  </div>
</template>
