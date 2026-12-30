<script setup lang="ts">
import type { ColorRGBA, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { ModelId, SurfaceId } from "@ogw_front/types/identifiers";
import { type NonEmptyArray, isNonEmpty } from "@ogw_front/utils/arrays";
import type { CollectionComponent } from "@ogw_internal/stores/data/model/collections";
import type { ColoringType } from "@ogw_front/types/attribute";
import { MODEL_SURFACE_COLORING } from "@ogw_front/utils/model_component_coloring";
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
  targetSurfaceIds: NonEmptyArray<SurfaceId>;
  collections: CollectionComponent[] | undefined;
  activeTab: TabName | undefined;
}
const { viewerId, modelId, targetSurfaceIds, collections, activeTab } = defineProps<Props>();

const dataStyleStore = useDataStyleStore(viewerId);
const hybridViewerStore = useHybridViewerStore(viewerId);

const referenceSurfaceId = computed<SurfaceId | undefined>(() =>
  collections ? targetSurfaceIds[0] : undefined,
);

// Visibility
const surfacesVisibility = computed<Visibility>({
  get: () => {
    if (collections) {
      return targetSurfaceIds.every((id) =>
        dataStyleStore.modelSurfaceRemoteVisibility(modelId, id),
      );
    }
    return dataStyleStore.modelComponentTypeRemoteVisibility(modelId, "Surface");
  },
  set: async (newValue) => {
    await dataStyleStore.setModelSurfacesRemoteVisibility(modelId, targetSurfaceIds, newValue);
    hybridViewerStore.remoteRender();
  },
});

// Color
const surfacesColor = computed<ColorRGBA | undefined>({
  get: () =>
    dataStyleStore.modelSurfaceRemoteColor(modelId, referenceSurfaceId.value) as
      | ColorRGBA
      | undefined,
  set: async (color) => {
    await dataStyleStore.setModelSurfacesRemoteColor(modelId, targetSurfaceIds, color);
    hybridViewerStore.remoteRender();
  },
});

const surfacesActiveColoring = computed<ColoringType | undefined>({
  get: () =>
    dataStyleStore.modelSurfaceRemoteActiveColoring(modelId, referenceSurfaceId.value) as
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
          return dataStyleStore.setModelSurfacesRemoteActiveColoring(
            modelId,
            childIds,
            coloringType,
            collection.id,
          );
        }),
      );
    } else {
      await dataStyleStore.setModelSurfacesRemoteActiveColoring(
        modelId,
        targetSurfaceIds,
        coloringType,
      );
    }
    hybridViewerStore.remoteRender();
  },
});

// Group Attributes
const target = {
  modelId: (): ModelId => modelId,
  componentIds: (): NonEmptyArray<SurfaceId> => targetSurfaceIds,
  referenceId: referenceSurfaceId,
};
const surfacesVertexAttribute = useComponentsAttributeStyle(viewerId, target, {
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
const surfacesPolygonAttribute = useComponentsAttributeStyle(viewerId, target, {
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
  <div v-show="!activeTab || activeTab === 'type'" data-testid="modelComponentTypeOptions">
    <VisibilitySwitch
      feature="dataStyle.visibility.type"
      data-testid="modelSurfacesVisibilitySwitch"
      v-model="surfacesVisibility"
    />
    <ViewerOptionsColoringTypeSelector
      feature="dataStyle.coloring.type"
      :data-id="modelId"
      :componentIds="targetSurfaceIds"
      v-model:coloring_style_key="surfacesActiveColoring"
      v-model:color="surfacesColor"
      v-model:vertex_attribute_name="surfacesVertexAttribute.name"
      v-model:vertex_attribute_item="surfacesVertexAttribute.item"
      v-model:vertex_attribute_range="surfacesVertexAttribute.range"
      v-model:vertex_attribute_color_map="surfacesVertexAttribute.colorMap"
      v-model:vertex_attribute_no_data_color="surfacesVertexAttribute.noDataColor"
      v-model:vertex_attribute_time_step="surfacesVertexAttribute.timeStep"
      v-model:polygon_attribute_name="surfacesPolygonAttribute.name"
      v-model:polygon_attribute_item="surfacesPolygonAttribute.item"
      v-model:polygon_attribute_range="surfacesPolygonAttribute.range"
      v-model:polygon_attribute_color_map="surfacesPolygonAttribute.colorMap"
      v-model:polygon_attribute_no_data_color="surfacesPolygonAttribute.noDataColor"
      v-model:polygon_attribute_time_step="surfacesPolygonAttribute.timeStep"
      :capabilities="MODEL_SURFACE_COLORING.capabilities"
      :schemas="MODEL_SURFACE_COLORING.schemas"
      :allowRandom="true"
    />
  </div>
</template>
