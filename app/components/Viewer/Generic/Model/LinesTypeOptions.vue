<script setup lang="ts">
import type {
  AttributeColorMap,
  AttributeRange,
  AttributeTimeStep,
  ColoringType,
} from "@ogw_front/types/attribute";
import type {
  AttributeItem,
  AttributeName,
  ColorRGBA,
  Visibility,
} from "@geode/opengeodeweb-viewer/schema_types";
import type { LineId, ModelId } from "@ogw_front/types/identifiers";
import { type NonEmptyArray, isNonEmpty } from "@ogw_front/utils/arrays";
import type { CollectionComponent } from "@ogw_internal/stores/data/model/collections";
import { MODEL_LINE_COLORING } from "@ogw_front/utils/model_component_coloring";
import type { TabName } from "@ogw_front/types/ui";
import ViewerOptionsColoringTypeSelector from "@ogw_front/components/Viewer/Options/ColoringTypeSelector.vue";
import VisibilitySwitch from "@ogw_front/components/Viewer/Options/VisibilitySwitch.vue";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

interface Props {
  modelId: ModelId;
  targetLineIds: NonEmptyArray<LineId>;
  collections: CollectionComponent[] | undefined;
  activeTab: TabName | undefined;
}
const { modelId, targetLineIds, collections, activeTab } = defineProps<Props>();

const dataStyleStore = useDataStyleStore();
const hybridViewerStore = useHybridViewerStore();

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
const linesVertexAttributeName = computed<AttributeName | undefined>({
  get: () => dataStyleStore.modelLinesRemoteVertexAttributeName(modelId, referenceLineId.value),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await dataStyleStore.setModelLinesRemoteVertexAttributeName(modelId, targetLineIds, newValue);
    hybridViewerStore.remoteRender();
  },
});

const linesVertexAttributeTimeStep = computed<AttributeTimeStep | undefined>({
  get: () => dataStyleStore.modelLinesRemoteVertexAttributeTimeStep(modelId, referenceLineId.value),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await dataStyleStore.setModelLinesRemoteVertexAttributeTimeStep(
      modelId,
      targetLineIds,
      newValue,
    );
    hybridViewerStore.remoteRender();
  },
});

const linesVertexAttributeItem = computed<AttributeItem>({
  get: () => dataStyleStore.modelLinesRemoteVertexAttributeItem(modelId, referenceLineId.value),
  set: async (newValue) => {
    await dataStyleStore.setModelLinesRemoteVertexAttributeItem(modelId, targetLineIds, newValue);
    hybridViewerStore.remoteRender();
  },
});

const linesVertexAttributeRange = computed<AttributeRange>({
  get: () => dataStyleStore.modelLinesRemoteVertexAttributeRange(modelId, referenceLineId.value),
  set: async (newValue) => {
    const [minimum, maximum] = newValue;
    if (minimum === undefined || maximum === undefined) {
      return;
    }
    await dataStyleStore.setModelLinesRemoteVertexAttributeRange(
      modelId,
      targetLineIds,
      minimum,
      maximum,
    );
    hybridViewerStore.remoteRender();
  },
});

const linesVertexAttributeColorMap = computed<AttributeColorMap | undefined, AttributeColorMap>({
  get: () => dataStyleStore.modelLinesRemoteVertexAttributeColorMap(modelId, referenceLineId.value),
  set: async (newValue) => {
    await dataStyleStore.setModelLinesRemoteVertexAttributeColorMap(
      modelId,
      targetLineIds,
      newValue,
    );
    hybridViewerStore.remoteRender();
  },
});

const linesVertexAttributeNoDataColor = computed<ColorRGBA>({
  get: () =>
    dataStyleStore.modelLinesRemoteVertexAttributeNoDataColor(modelId, referenceLineId.value),
  set: async (newValue) => {
    await dataStyleStore.setModelLinesRemoteVertexAttributeNoDataColor(
      modelId,
      targetLineIds,
      newValue,
    );
    hybridViewerStore.remoteRender();
  },
});

const linesEdgeAttributeName = computed<AttributeName | undefined>({
  get: () => dataStyleStore.modelLinesRemoteEdgeAttributeName(modelId, referenceLineId.value),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await dataStyleStore.setModelLinesRemoteEdgeAttributeName(modelId, targetLineIds, newValue);
    hybridViewerStore.remoteRender();
  },
});

const linesEdgeAttributeTimeStep = computed<AttributeTimeStep | undefined>({
  get: () => dataStyleStore.modelLinesRemoteEdgeAttributeTimeStep(modelId, referenceLineId.value),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await dataStyleStore.setModelLinesRemoteEdgeAttributeTimeStep(modelId, targetLineIds, newValue);
    hybridViewerStore.remoteRender();
  },
});

const linesEdgeAttributeItem = computed<AttributeItem>({
  get: () => dataStyleStore.modelLinesRemoteEdgeAttributeItem(modelId, referenceLineId.value),
  set: async (newValue) => {
    await dataStyleStore.setModelLinesRemoteEdgeAttributeItem(modelId, targetLineIds, newValue);
    hybridViewerStore.remoteRender();
  },
});

const linesEdgeAttributeRange = computed<AttributeRange>({
  get: () => dataStyleStore.modelLinesRemoteEdgeAttributeRange(modelId, referenceLineId.value),
  set: async (newValue) => {
    const [minimum, maximum] = newValue;
    if (minimum === undefined || maximum === undefined) {
      return;
    }
    await dataStyleStore.setModelLinesRemoteEdgeAttributeRange(
      modelId,
      targetLineIds,
      minimum,
      maximum,
    );
    hybridViewerStore.remoteRender();
  },
});

const linesEdgeAttributeColorMap = computed<AttributeColorMap | undefined, AttributeColorMap>({
  get: () => dataStyleStore.modelLinesRemoteEdgeAttributeColorMap(modelId, referenceLineId.value),
  set: async (newValue) => {
    await dataStyleStore.setModelLinesRemoteEdgeAttributeColorMap(modelId, targetLineIds, newValue);
    hybridViewerStore.remoteRender();
  },
});

const linesEdgeAttributeNoDataColor = computed<ColorRGBA>({
  get: () =>
    dataStyleStore.modelLinesRemoteEdgeAttributeNoDataColor(modelId, referenceLineId.value),
  set: async (newValue) => {
    await dataStyleStore.setModelLinesRemoteEdgeAttributeNoDataColor(
      modelId,
      targetLineIds,
      newValue,
    );
    hybridViewerStore.remoteRender();
  },
});

const { capabilities, schemas: attributeSchemas } = MODEL_LINE_COLORING;
</script>

<template>
  <div v-show="!activeTab || activeTab === 'type'" data-testid="modelComponentTypeOptions">
    <VisibilitySwitch data-testid="modelLinesVisibilitySwitch" v-model="linesVisibility" />
    <ViewerOptionsColoringTypeSelector
      :data-id="modelId"
      :componentIds="targetLineIds"
      v-model:coloring_style_key="linesActiveColoring"
      v-model:color="linesColor"
      v-model:vertex_attribute_name="linesVertexAttributeName"
      v-model:vertex_attribute_item="linesVertexAttributeItem"
      v-model:vertex_attribute_range="linesVertexAttributeRange"
      v-model:vertex_attribute_color_map="linesVertexAttributeColorMap"
      v-model:vertex_attribute_no_data_color="linesVertexAttributeNoDataColor"
      v-model:vertex_attribute_time_step="linesVertexAttributeTimeStep"
      v-model:edge_attribute_name="linesEdgeAttributeName"
      v-model:edge_attribute_item="linesEdgeAttributeItem"
      v-model:edge_attribute_range="linesEdgeAttributeRange"
      v-model:edge_attribute_color_map="linesEdgeAttributeColorMap"
      v-model:edge_attribute_no_data_color="linesEdgeAttributeNoDataColor"
      v-model:edge_attribute_time_step="linesEdgeAttributeTimeStep"
      :capabilities="capabilities"
      :schemas="attributeSchemas"
      :allowRandom="true"
    />
  </div>
</template>
