<script setup lang="ts">
import type { ColorRGBA, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { ModelId, SurfaceId } from "@ogw_front/types/identifiers";
import type { ColoringType } from "@ogw_front/types/attribute";
import { MODEL_SURFACE_COLORING } from "@ogw_front/utils/model_component_coloring";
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
  surfaceId: SurfaceId;
  activeTab: TabName | undefined;
}
const { viewerId, modelId, surfaceId, activeTab } = defineProps<Props>();

const dataStyleStore = useDataStyleStore(viewerId);
const hybridViewerStore = useHybridViewerStore(viewerId);

const surfaceComponentIds = computed<NonEmptyArray<SurfaceId>>(() => [surfaceId]);

const surfaceVisibility = computed<Visibility | undefined>({
  get: () => dataStyleStore.modelSurfaceRemoteVisibility(modelId, surfaceId) as boolean | undefined,
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await dataStyleStore.setModelSurfacesRemoteVisibility(modelId, [surfaceId], newValue);
    hybridViewerStore.remoteRender();
  },
});

const surfaceColor = computed<ColorRGBA | undefined>({
  get: () => dataStyleStore.modelSurfaceRemoteColor(modelId, surfaceId) as ColorRGBA | undefined,
  set: async (color) => {
    await dataStyleStore.setModelSurfacesRemoteColor(modelId, [surfaceId], color);
    hybridViewerStore.remoteRender();
  },
});

const surfaceActiveColoring = computed<ColoringType | undefined>({
  get: () =>
    dataStyleStore.modelSurfaceRemoteActiveColoring(modelId, surfaceId) as ColoringType | undefined,
  set: async (coloringType) => {
    if (typeof coloringType !== "string") {
      return;
    }
    await dataStyleStore.setModelSurfacesRemoteActiveColoring(modelId, [surfaceId], coloringType);
    hybridViewerStore.remoteRender();
  },
});

// Individual Attributes
const target = {
  modelId: (): ModelId => modelId,
  componentIds: (): NonEmptyArray<SurfaceId> => surfaceComponentIds.value,
  referenceId: (): SurfaceId => surfaceId,
};
const vertexAttribute = useComponentsAttributeStyle(viewerId, target, {
  name: dataStyleStore.modelSurfacesRemoteVertexAttributeName,
  setName: dataStyleStore.setModelSurfacesRemoteVertexAttributeName,
  timeStep: dataStyleStore.modelSurfacesRemoteVertexAttributeTimeStep,
  setTimeStep: dataStyleStore.setModelSurfacesRemoteVertexAttributeTimeStep,
  item: dataStyleStore.modelSurfacesRemoteVertexAttributeItem,
  setItem: dataStyleStore.setModelSurfacesRemoteVertexAttributeItem,
  range: dataStyleStore.modelSurfacesRemoteVertexAttributeRange,
  setRange: dataStyleStore.setModelSurfacesRemoteVertexAttributeRange,
  colorMap: dataStyleStore.modelSurfacesRemoteVertexAttributeColorMap,
  setColorMap: dataStyleStore.setModelSurfacesRemoteVertexAttributeColorMap,
  noDataColor: dataStyleStore.modelSurfacesRemoteVertexAttributeNoDataColor,
  setNoDataColor: dataStyleStore.setModelSurfacesRemoteVertexAttributeNoDataColor,
});
const polygonAttribute = useComponentsAttributeStyle(viewerId, target, {
  name: dataStyleStore.modelSurfacesRemotePolygonAttributeName,
  setName: dataStyleStore.setModelSurfacesRemotePolygonAttributeName,
  timeStep: dataStyleStore.modelSurfacesRemotePolygonAttributeTimeStep,
  setTimeStep: dataStyleStore.setModelSurfacesRemotePolygonAttributeTimeStep,
  item: dataStyleStore.modelSurfacesRemotePolygonAttributeItem,
  setItem: dataStyleStore.setModelSurfacesRemotePolygonAttributeItem,
  range: dataStyleStore.modelSurfacesRemotePolygonAttributeRange,
  setRange: dataStyleStore.setModelSurfacesRemotePolygonAttributeRange,
  colorMap: dataStyleStore.modelSurfacesRemotePolygonAttributeColorMap,
  setColorMap: dataStyleStore.setModelSurfacesRemotePolygonAttributeColorMap,
  noDataColor: dataStyleStore.modelSurfacesRemotePolygonAttributeNoDataColor,
  setNoDataColor: dataStyleStore.setModelSurfacesRemotePolygonAttributeNoDataColor,
});
</script>

<template>
  <div v-show="!activeTab || activeTab === 'component'" data-testid="modelComponentOptions">
    <VisibilitySwitch feature="dataStyle.visibility.component" v-model="surfaceVisibility" />
    <ViewerOptionsColoringTypeSelector
      feature="dataStyle.coloring.component"
      :data-id="modelId"
      :componentIds="surfaceComponentIds"
      v-model:coloring_style_key="surfaceActiveColoring"
      v-model:color="surfaceColor"
      v-model:vertex_attribute_name="vertexAttribute.name"
      v-model:vertex_attribute_item="vertexAttribute.item"
      v-model:vertex_attribute_range="vertexAttribute.range"
      v-model:vertex_attribute_color_map="vertexAttribute.colorMap"
      v-model:vertex_attribute_no_data_color="vertexAttribute.noDataColor"
      v-model:vertex_attribute_time_step="vertexAttribute.timeStep"
      v-model:polygon_attribute_name="polygonAttribute.name"
      v-model:polygon_attribute_item="polygonAttribute.item"
      v-model:polygon_attribute_range="polygonAttribute.range"
      v-model:polygon_attribute_color_map="polygonAttribute.colorMap"
      v-model:polygon_attribute_no_data_color="polygonAttribute.noDataColor"
      v-model:polygon_attribute_time_step="polygonAttribute.timeStep"
      :capabilities="MODEL_SURFACE_COLORING.capabilities"
      :schemas="MODEL_SURFACE_COLORING.schemas"
      :allowRandom="true"
    />
  </div>
</template>
