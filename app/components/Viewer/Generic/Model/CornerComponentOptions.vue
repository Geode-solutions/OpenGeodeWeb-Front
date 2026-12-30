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
import type { CornerId, ModelId } from "@ogw_front/types/identifiers";
import { MODEL_VERTEX_COLORING } from "@ogw_front/utils/model_component_coloring";
import type { NonEmptyArray } from "@ogw_front/utils/arrays";
import type { TabName } from "@ogw_front/types/ui";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import ViewerOptionsColoringTypeSelector from "@ogw_front/components/Viewer/Options/ColoringTypeSelector.vue";
import VisibilitySwitch from "@ogw_front/components/Viewer/Options/VisibilitySwitch.vue";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

interface Props {
  viewerId: ViewerId;
  modelId: ModelId;
  cornerId: CornerId | undefined;
  activeTab: TabName | undefined;
}
const { viewerId, modelId, cornerId, activeTab } = defineProps<Props>();

const dataStyleStore = useDataStyleStore(viewerId);
const hybridViewerStore = useHybridViewerStore(viewerId);

const cornerComponentIds = computed<NonEmptyArray<CornerId> | undefined>(() => {
  if (cornerId === undefined) {
    return undefined;
  }
  return [cornerId];
});

const cornerVisibility = computed<Visibility | undefined>({
  get: () => dataStyleStore.modelCornerRemoteVisibility(modelId, cornerId) as boolean | undefined,
  set: async (newValue) => {
    if (newValue === undefined || cornerId === undefined) {
      return;
    }
    await dataStyleStore.setModelCornersRemoteVisibility(modelId, [cornerId], newValue);
    hybridViewerStore.remoteRender();
  },
});

const cornerColor = computed<ColorRGBA | undefined>({
  get: () => dataStyleStore.modelCornerRemoteColor(modelId, cornerId) as ColorRGBA | undefined,
  set: async (color) => {
    if (cornerId === undefined) {
      return;
    }
    await dataStyleStore.setModelCornersRemoteColor(modelId, [cornerId], color);
    hybridViewerStore.remoteRender();
  },
});

const cornerActiveColoring = computed<ColoringType | undefined>({
  get: () =>
    dataStyleStore.modelCornerRemoteActiveColoring(modelId, cornerId) as ColoringType | undefined,
  set: async (coloringType) => {
    if (cornerId === undefined || typeof coloringType !== "string") {
      return;
    }
    await dataStyleStore.setModelCornersRemoteActiveColoring(modelId, [cornerId], coloringType);
    hybridViewerStore.remoteRender();
  },
});

// Individual Attributes
const vertexAttributeName = computed<AttributeName | undefined>({
  get: () => dataStyleStore.modelCornersRemoteVertexAttributeName(modelId, cornerId),
  set: async (newValue) => {
    if (cornerId === undefined || newValue === undefined) {
      return;
    }
    await dataStyleStore.setModelCornersRemoteVertexAttributeName(modelId, [cornerId], newValue);
    hybridViewerStore.remoteRender();
  },
});

const vertexAttributeTimeStep = computed<AttributeTimeStep | undefined>({
  get: () => dataStyleStore.modelCornersRemoteVertexAttributeTimeStep(modelId, cornerId),
  set: async (newValue) => {
    if (cornerId === undefined || newValue === undefined) {
      return;
    }
    await dataStyleStore.setModelCornersRemoteVertexAttributeTimeStep(
      modelId,
      [cornerId],
      newValue,
    );
    hybridViewerStore.remoteRender();
  },
});

const vertexAttributeItem = computed<AttributeItem>({
  get: () => dataStyleStore.modelCornersRemoteVertexAttributeItem(modelId, cornerId),
  set: async (newValue) => {
    if (cornerId === undefined) {
      return;
    }
    await dataStyleStore.setModelCornersRemoteVertexAttributeItem(modelId, [cornerId], newValue);
    hybridViewerStore.remoteRender();
  },
});

const vertexAttributeRange = computed<AttributeRange>({
  get: () => dataStyleStore.modelCornersRemoteVertexAttributeRange(modelId, cornerId),
  set: async (newValue) => {
    const [minimum, maximum] = newValue;
    if (cornerId === undefined || minimum === undefined || maximum === undefined) {
      return;
    }
    await dataStyleStore.setModelCornersRemoteVertexAttributeRange(
      modelId,
      [cornerId],
      minimum,
      maximum,
    );
    hybridViewerStore.remoteRender();
  },
});

const vertexAttributeColorMap = computed<AttributeColorMap | undefined, AttributeColorMap>({
  get: () => dataStyleStore.modelCornersRemoteVertexAttributeColorMap(modelId, cornerId),
  set: async (newValue) => {
    if (cornerId === undefined) {
      return;
    }
    await dataStyleStore.setModelCornersRemoteVertexAttributeColorMap(
      modelId,
      [cornerId],
      newValue,
    );
    hybridViewerStore.remoteRender();
  },
});

const vertexAttributeNoDataColor = computed<ColorRGBA>({
  get: () => dataStyleStore.modelCornersRemoteVertexAttributeNoDataColor(modelId, cornerId),
  set: async (newValue) => {
    if (cornerId === undefined) {
      return;
    }
    await dataStyleStore.setModelCornersRemoteVertexAttributeNoDataColor(
      modelId,
      [cornerId],
      newValue,
    );
    hybridViewerStore.remoteRender();
  },
});

const { capabilities, schemas: attributeSchemas } = MODEL_VERTEX_COLORING;
</script>

<template>
  <div v-show="!activeTab || activeTab === 'component'" data-testid="modelComponentOptions">
    <VisibilitySwitch feature="dataStyle.visibility.component" v-model="cornerVisibility" />
    <ViewerOptionsColoringTypeSelector
      feature="dataStyle.coloring.component"
      :data-id="modelId"
      v-if="cornerComponentIds"
      :componentIds="cornerComponentIds"
      v-model:coloring_style_key="cornerActiveColoring"
      v-model:color="cornerColor"
      v-model:vertex_attribute_name="vertexAttributeName"
      v-model:vertex_attribute_item="vertexAttributeItem"
      v-model:vertex_attribute_range="vertexAttributeRange"
      v-model:vertex_attribute_color_map="vertexAttributeColorMap"
      v-model:vertex_attribute_no_data_color="vertexAttributeNoDataColor"
      v-model:vertex_attribute_time_step="vertexAttributeTimeStep"
      :capabilities="capabilities"
      :schemas="attributeSchemas"
      :allowRandom="true"
    />
  </div>
</template>
