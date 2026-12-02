<script setup lang="ts">
// oxlint-disable eslint/max-lines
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
import type { ModelId, SurfaceId } from "@ogw_front/types/identifiers";
import { type NonEmptyArray, isNonEmpty } from "@ogw_front/utils/arrays";
import type { CollectionComponent } from "@ogw_internal/stores/data/model/collections";
import type { TabName } from "@ogw_front/types/ui";
import ViewerOptionsColoringTypeSelector from "@ogw_front/components/Viewer/Options/ColoringTypeSelector.vue";
import VisibilitySwitch from "@ogw_front/components/Viewer/Options/VisibilitySwitch.vue";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerId } from "@ogw_front/composables/viewer_id";

interface Props {
  modelId: ModelId;
  surfaceId: SurfaceId | undefined;
  targetSurfaceIds: NonEmptyArray<SurfaceId>;
  collections: CollectionComponent[] | undefined;
  activeTab: TabName | undefined;
}
const { modelId, surfaceId, targetSurfaceIds, collections, activeTab } = defineProps<Props>();

const viewerId = useViewerId();
const dataStyleStore = useDataStyleStore(viewerId);
const hybridViewerStore = useHybridViewerStore(viewerId);

const referenceSurfaceId = computed<SurfaceId | undefined>(() =>
  collections ? targetSurfaceIds[0] : undefined,
);

const surfaceComponentIds = computed<NonEmptyArray<SurfaceId> | undefined>(() => {
  if (surfaceId === undefined) {
    return undefined;
  }
  return [surfaceId];
});

// Visibility
const surfacesVisibility = computed<Visibility>({
  get: () => {
    if (collections) {
      return targetSurfaceIds.every((id) => dataStyleStore.modelSurfaceVisibility(modelId, id));
    }
    return dataStyleStore.modelComponentTypeVisibility(modelId, "Surface");
  },
  set: async (newValue) => {
    await dataStyleStore.setModelSurfacesVisibility(modelId, targetSurfaceIds, newValue);
    hybridViewerStore.remoteRender();
  },
});

const surfaceVisibility = computed<Visibility>({
  get: () => dataStyleStore.modelSurfaceVisibility(modelId, surfaceId) as boolean | undefined,
  set: async (newValue) => {
    if (surfaceId === undefined) {
      return;
    }
    await dataStyleStore.setModelSurfacesVisibility(modelId, [surfaceId], newValue);
    hybridViewerStore.remoteRender();
  },
});

// Color
const surfacesColor = computed<ColorRGBA | undefined>({
  get: () =>
    dataStyleStore.modelSurfaceColor(modelId, referenceSurfaceId.value) as ColorRGBA | undefined,
  set: async (color) => {
    await dataStyleStore.setModelSurfacesColor(modelId, targetSurfaceIds, color);
    hybridViewerStore.remoteRender();
  },
});

const surfaceColor = computed<ColorRGBA | undefined>({
  get: () => dataStyleStore.modelSurfaceColor(modelId, surfaceId) as ColorRGBA | undefined,
  set: async (color) => {
    if (surfaceId === undefined) {
      return;
    }
    await dataStyleStore.setModelSurfacesColor(modelId, [surfaceId], color);
    hybridViewerStore.remoteRender();
  },
});

const surfacesActiveColoring = computed<ColoringType | undefined>({
  get: () =>
    dataStyleStore.modelSurfaceActiveColoring(modelId, referenceSurfaceId.value) as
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
          return dataStyleStore.setModelSurfacesActiveColoring(
            modelId,
            childIds,
            coloringType,
            collection.id,
          );
        }),
      );
    } else {
      await dataStyleStore.setModelSurfacesActiveColoring(modelId, targetSurfaceIds, coloringType);
    }
    hybridViewerStore.remoteRender();
  },
});

const surfaceActiveColoring = computed<ColoringType | undefined>({
  get: () =>
    dataStyleStore.modelSurfaceActiveColoring(modelId, surfaceId) as ColoringType | undefined,
  set: async (coloringType) => {
    if (surfaceId === undefined || typeof coloringType !== "string") {
      return;
    }
    await dataStyleStore.setModelSurfacesActiveColoring(modelId, [surfaceId], coloringType);
    hybridViewerStore.remoteRender();
  },
});

// Group Attributes
const surfacesVertexAttributeName = computed<AttributeName | undefined>({
  get: () => dataStyleStore.modelSurfacesVertexAttributeName(modelId, referenceSurfaceId.value),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await dataStyleStore.setModelSurfacesVertexAttributeName(modelId, targetSurfaceIds, newValue);
    hybridViewerStore.remoteRender();
  },
});

const surfacesVertexAttributeTimeStep = computed<AttributeTimeStep | undefined>({
  get: () => dataStyleStore.modelSurfacesVertexAttributeTimeStep(modelId, referenceSurfaceId.value),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await dataStyleStore.setModelSurfacesVertexAttributeTimeStep(
      modelId,
      targetSurfaceIds,
      newValue,
    );
    hybridViewerStore.remoteRender();
  },
});

const surfacesVertexAttributeItem = computed<AttributeItem>({
  get: () => dataStyleStore.modelSurfacesVertexAttributeItem(modelId, referenceSurfaceId.value),
  set: async (newValue) => {
    await dataStyleStore.setModelSurfacesVertexAttributeItem(modelId, targetSurfaceIds, newValue);
    hybridViewerStore.remoteRender();
  },
});

const surfacesVertexAttributeRange = computed<AttributeRange>({
  get: () => dataStyleStore.modelSurfacesVertexAttributeRange(modelId, referenceSurfaceId.value),
  set: async (newValue) => {
    const [minimum, maximum] = newValue;
    if (minimum === undefined || maximum === undefined) {
      return;
    }
    await dataStyleStore.setModelSurfacesVertexAttributeRange(
      modelId,
      targetSurfaceIds,
      minimum,
      maximum,
    );
    hybridViewerStore.remoteRender();
  },
});

const surfacesVertexAttributeColorMap = computed<AttributeColorMap | undefined, AttributeColorMap>({
  get: () => dataStyleStore.modelSurfacesVertexAttributeColorMap(modelId, referenceSurfaceId.value),
  set: async (newValue) => {
    await dataStyleStore.setModelSurfacesVertexAttributeColorMap(
      modelId,
      targetSurfaceIds,
      newValue,
    );
    hybridViewerStore.remoteRender();
  },
});

const surfacesVertexAttributeNoDataColor = computed<ColorRGBA>({
  get: () =>
    dataStyleStore.modelSurfacesVertexAttributeNoDataColor(modelId, referenceSurfaceId.value),
  set: async (newValue) => {
    await dataStyleStore.setModelSurfacesVertexAttributeNoDataColor(
      modelId,
      targetSurfaceIds,
      newValue,
    );
    hybridViewerStore.remoteRender();
  },
});

const surfacesPolygonAttributeName = computed<AttributeName | undefined>({
  get: () => dataStyleStore.modelSurfacesPolygonAttributeName(modelId, referenceSurfaceId.value),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await dataStyleStore.setModelSurfacesPolygonAttributeName(modelId, targetSurfaceIds, newValue);
    hybridViewerStore.remoteRender();
  },
});

const surfacesPolygonAttributeTimeStep = computed<AttributeTimeStep | undefined>({
  get: () =>
    dataStyleStore.modelSurfacesPolygonAttributeTimeStep(modelId, referenceSurfaceId.value),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await dataStyleStore.setModelSurfacesPolygonAttributeTimeStep(
      modelId,
      targetSurfaceIds,
      newValue,
    );
    hybridViewerStore.remoteRender();
  },
});

const surfacesPolygonAttributeItem = computed<AttributeItem>({
  get: () => dataStyleStore.modelSurfacesPolygonAttributeItem(modelId, referenceSurfaceId.value),
  set: async (newValue) => {
    await dataStyleStore.setModelSurfacesPolygonAttributeItem(modelId, targetSurfaceIds, newValue);
    hybridViewerStore.remoteRender();
  },
});

const surfacesPolygonAttributeRange = computed<AttributeRange>({
  get: () => dataStyleStore.modelSurfacesPolygonAttributeRange(modelId, referenceSurfaceId.value),
  set: async (newValue) => {
    const [minimum, maximum] = newValue;
    if (minimum === undefined || maximum === undefined) {
      return;
    }
    await dataStyleStore.setModelSurfacesPolygonAttributeRange(
      modelId,
      targetSurfaceIds,
      minimum,
      maximum,
    );
    hybridViewerStore.remoteRender();
  },
});

const surfacesPolygonAttributeColorMap = computed<AttributeColorMap | undefined, AttributeColorMap>(
  {
    get: () =>
      dataStyleStore.modelSurfacesPolygonAttributeColorMap(modelId, referenceSurfaceId.value),
    set: async (newValue) => {
      await dataStyleStore.setModelSurfacesPolygonAttributeColorMap(
        modelId,
        targetSurfaceIds,
        newValue,
      );
      hybridViewerStore.remoteRender();
    },
  },
);

const surfacesPolygonAttributeNoDataColor = computed<ColorRGBA>({
  get: () =>
    dataStyleStore.modelSurfacesPolygonAttributeNoDataColor(modelId, referenceSurfaceId.value),
  set: async (newValue) => {
    await dataStyleStore.setModelSurfacesPolygonAttributeNoDataColor(
      modelId,
      targetSurfaceIds,
      newValue,
    );
    hybridViewerStore.remoteRender();
  },
});

// Individual Attributes
const vertexAttributeName = computed<AttributeName | undefined>({
  get: () => dataStyleStore.modelSurfacesVertexAttributeName(modelId, surfaceId),
  set: async (newValue) => {
    if (surfaceId === undefined || newValue === undefined) {
      return;
    }
    await dataStyleStore.setModelSurfacesVertexAttributeName(modelId, [surfaceId], newValue);
    hybridViewerStore.remoteRender();
  },
});

const vertexAttributeTimeStep = computed<AttributeTimeStep | undefined>({
  get: () => dataStyleStore.modelSurfacesVertexAttributeTimeStep(modelId, surfaceId),
  set: async (newValue) => {
    if (surfaceId === undefined || newValue === undefined) {
      return;
    }
    await dataStyleStore.setModelSurfacesVertexAttributeTimeStep(modelId, [surfaceId], newValue);
    hybridViewerStore.remoteRender();
  },
});

const vertexAttributeItem = computed<AttributeItem>({
  get: () => dataStyleStore.modelSurfacesVertexAttributeItem(modelId, surfaceId),
  set: async (newValue) => {
    if (surfaceId === undefined) {
      return;
    }
    await dataStyleStore.setModelSurfacesVertexAttributeItem(modelId, [surfaceId], newValue);
    hybridViewerStore.remoteRender();
  },
});

const vertexAttributeRange = computed<AttributeRange>({
  get: () => dataStyleStore.modelSurfacesVertexAttributeRange(modelId, surfaceId),
  set: async (newValue) => {
    const [minimum, maximum] = newValue;
    if (surfaceId === undefined || minimum === undefined || maximum === undefined) {
      return;
    }
    await dataStyleStore.setModelSurfacesVertexAttributeRange(
      modelId,
      [surfaceId],
      minimum,
      maximum,
    );
    hybridViewerStore.remoteRender();
  },
});

const vertexAttributeColorMap = computed<AttributeColorMap | undefined, AttributeColorMap>({
  get: () => dataStyleStore.modelSurfacesVertexAttributeColorMap(modelId, surfaceId),
  set: async (newValue) => {
    if (surfaceId === undefined) {
      return;
    }
    await dataStyleStore.setModelSurfacesVertexAttributeColorMap(modelId, [surfaceId], newValue);
    hybridViewerStore.remoteRender();
  },
});

const vertexAttributeNoDataColor = computed<ColorRGBA>({
  get: () => dataStyleStore.modelSurfacesVertexAttributeNoDataColor(modelId, surfaceId),
  set: async (newValue) => {
    if (surfaceId === undefined) {
      return;
    }
    await dataStyleStore.setModelSurfacesVertexAttributeNoDataColor(modelId, [surfaceId], newValue);
    hybridViewerStore.remoteRender();
  },
});

const polygonAttributeName = computed<AttributeName | undefined>({
  get: () => dataStyleStore.modelSurfacesPolygonAttributeName(modelId, surfaceId),
  set: async (newValue) => {
    if (surfaceId === undefined || newValue === undefined) {
      return;
    }
    await dataStyleStore.setModelSurfacesPolygonAttributeName(modelId, [surfaceId], newValue);
    hybridViewerStore.remoteRender();
  },
});

const polygonAttributeTimeStep = computed<AttributeTimeStep | undefined>({
  get: () => dataStyleStore.modelSurfacesPolygonAttributeTimeStep(modelId, surfaceId),
  set: async (newValue) => {
    if (surfaceId === undefined || newValue === undefined) {
      return;
    }
    await dataStyleStore.setModelSurfacesPolygonAttributeTimeStep(modelId, [surfaceId], newValue);
    hybridViewerStore.remoteRender();
  },
});

const polygonAttributeItem = computed<AttributeItem>({
  get: () => dataStyleStore.modelSurfacesPolygonAttributeItem(modelId, surfaceId),
  set: async (newValue) => {
    if (surfaceId === undefined) {
      return;
    }
    await dataStyleStore.setModelSurfacesPolygonAttributeItem(modelId, [surfaceId], newValue);
    hybridViewerStore.remoteRender();
  },
});

const polygonAttributeRange = computed<AttributeRange>({
  get: () => dataStyleStore.modelSurfacesPolygonAttributeRange(modelId, surfaceId),
  set: async (newValue) => {
    const [minimum, maximum] = newValue;
    if (surfaceId === undefined || minimum === undefined || maximum === undefined) {
      return;
    }
    await dataStyleStore.setModelSurfacesPolygonAttributeRange(
      modelId,
      [surfaceId],
      minimum,
      maximum,
    );
    hybridViewerStore.remoteRender();
  },
});

const polygonAttributeColorMap = computed<AttributeColorMap | undefined, AttributeColorMap>({
  get: () => dataStyleStore.modelSurfacesPolygonAttributeColorMap(modelId, surfaceId),
  set: async (newValue) => {
    if (surfaceId === undefined) {
      return;
    }
    await dataStyleStore.setModelSurfacesPolygonAttributeColorMap(modelId, [surfaceId], newValue);
    hybridViewerStore.remoteRender();
  },
});

const polygonAttributeNoDataColor = computed<ColorRGBA>({
  get: () => dataStyleStore.modelSurfacesPolygonAttributeNoDataColor(modelId, surfaceId),
  set: async (newValue) => {
    if (surfaceId === undefined) {
      return;
    }
    await dataStyleStore.setModelSurfacesPolygonAttributeNoDataColor(
      modelId,
      [surfaceId],
      newValue,
    );
    hybridViewerStore.remoteRender();
  },
});

const capabilities = {
  color: { available: true },
  textures: { available: false },
  vertex: { available: true },
  edge: { available: false },
  cell: { available: false },
  polygon: { available: true },
  polyhedron: { available: false },
};

const backSchemas = back_schemas.opengeodeweb_back;
const attributeSchemas = {
  vertex: {
    names: backSchemas.model_component_vertex_attribute_names,
    range: backSchemas.model_component_vertex_attribute_range,
  },
  polygon: {
    names: backSchemas.model_component_polygon_attribute_names,
    range: backSchemas.model_component_polygon_attribute_range,
  },
};
</script>

<template>
  <div v-show="!activeTab || activeTab === 'type'" data-testid="modelComponentTypeOptions">
    <VisibilitySwitch data-testid="modelSurfacesVisibilitySwitch" v-model="surfacesVisibility" />
    <ViewerOptionsColoringTypeSelector
      :data-id="modelId"
      :componentIds="targetSurfaceIds"
      v-model:coloring_style_key="surfacesActiveColoring"
      v-model:color="surfacesColor"
      v-model:vertex_attribute_name="surfacesVertexAttributeName"
      v-model:vertex_attribute_item="surfacesVertexAttributeItem"
      v-model:vertex_attribute_range="surfacesVertexAttributeRange"
      v-model:vertex_attribute_color_map="surfacesVertexAttributeColorMap"
      v-model:vertex_attribute_no_data_color="surfacesVertexAttributeNoDataColor"
      v-model:vertex_attribute_time_step="surfacesVertexAttributeTimeStep"
      v-model:polygon_attribute_name="surfacesPolygonAttributeName"
      v-model:polygon_attribute_item="surfacesPolygonAttributeItem"
      v-model:polygon_attribute_range="surfacesPolygonAttributeRange"
      v-model:polygon_attribute_color_map="surfacesPolygonAttributeColorMap"
      v-model:polygon_attribute_no_data_color="surfacesPolygonAttributeNoDataColor"
      v-model:polygon_attribute_time_step="surfacesPolygonAttributeTimeStep"
      :capabilities="capabilities"
      :schemas="attributeSchemas"
      :allowRandom="true"
    />
  </div>

  <div
    v-if="surfaceId"
    v-show="!activeTab || activeTab === 'component'"
    data-testid="modelComponentOptions"
  >
    <VisibilitySwitch v-model="surfaceVisibility" />
    <ViewerOptionsColoringTypeSelector
      :data-id="modelId"
      v-if="surfaceComponentIds"
      :componentIds="surfaceComponentIds"
      v-model:coloring_style_key="surfaceActiveColoring"
      v-model:color="surfaceColor"
      v-model:vertex_attribute_name="vertexAttributeName"
      v-model:vertex_attribute_item="vertexAttributeItem"
      v-model:vertex_attribute_range="vertexAttributeRange"
      v-model:vertex_attribute_color_map="vertexAttributeColorMap"
      v-model:vertex_attribute_no_data_color="vertexAttributeNoDataColor"
      v-model:vertex_attribute_time_step="vertexAttributeTimeStep"
      v-model:polygon_attribute_name="polygonAttributeName"
      v-model:polygon_attribute_item="polygonAttributeItem"
      v-model:polygon_attribute_range="polygonAttributeRange"
      v-model:polygon_attribute_color_map="polygonAttributeColorMap"
      v-model:polygon_attribute_no_data_color="polygonAttributeNoDataColor"
      v-model:polygon_attribute_time_step="polygonAttributeTimeStep"
      :capabilities="capabilities"
      :schemas="attributeSchemas"
      :allowRandom="true"
    />
  </div>
</template>
