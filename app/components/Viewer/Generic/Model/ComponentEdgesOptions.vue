<script setup lang="ts">
import type { AttributeColorMap, AttributeRange, ColoringType } from "@ogw_front/types/attribute";
import type {
  AttributeItem,
  AttributeName,
  ColorRGBA,
  EdgeWidth,
  Visibility,
} from "@geode/opengeodeweb-viewer/schema_types";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type {
  ModelEdgesComponentType,
  ModelEdgesTarget,
} from "@ogw_front/types/props/viewer/generic_model";
import { type NonEmptyArray, isNonEmpty } from "@ogw_front/utils/arrays";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import ViewerOptionsColoringTypeSelector from "@ogw_front/components/Viewer/Options/ColoringTypeSelector.vue";
import ViewerOptionsWidthSlider from "@ogw_front/components/Viewer/Options/Sliders/Width.vue";
import VisibilitySwitch from "@ogw_front/components/Viewer/Options/VisibilitySwitch.vue";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

interface Props {
  viewerId: ViewerId;
  modelId: ModelId;
  targets: ModelEdgesTarget[];
  referenceComponentId?: ModelComponentId;
}
const { viewerId, modelId, targets, referenceComponentId = undefined } = defineProps<Props>();

const dataStyleStore = useDataStyleStore(viewerId);
const hybridViewerStore = useHybridViewerStore(viewerId);

// Each component type exposes its own edges functions in the data style store
const EDGES_STYLES = {
  Surface: {
    visibility: dataStyleStore.modelSurfaceEdgesRemoteVisibility,
    width: dataStyleStore.modelSurfaceEdgesRemoteWidth,
    color: dataStyleStore.modelSurfaceEdgesRemoteColor,
    activeColoring: dataStyleStore.modelSurfaceEdgesRemoteActiveColoring,
    vertexAttributeName: dataStyleStore.modelSurfaceEdgesRemoteVertexAttributeName,
    vertexAttributeItem: dataStyleStore.modelSurfaceEdgesRemoteVertexAttributeItem,
    vertexAttributeRange: dataStyleStore.modelSurfaceEdgesRemoteVertexAttributeRange,
    vertexAttributeColorMap: dataStyleStore.modelSurfaceEdgesRemoteVertexAttributeColorMap,
    vertexAttributeNoDataColor: dataStyleStore.modelSurfaceEdgesRemoteVertexAttributeNoDataColor,
    setVisibility: dataStyleStore.setModelSurfacesEdgesRemoteVisibility,
    setWidth: dataStyleStore.setModelSurfacesEdgesRemoteWidth,
    setColor: dataStyleStore.setModelSurfacesEdgesRemoteColor,
    setActiveColoring: dataStyleStore.setModelSurfacesEdgesRemoteActiveColoring,
    setVertexAttributeName: dataStyleStore.setModelSurfacesEdgesRemoteVertexAttributeName,
    setVertexAttributeItem: dataStyleStore.setModelSurfacesEdgesRemoteVertexAttributeItem,
    setVertexAttributeRange: dataStyleStore.setModelSurfacesEdgesRemoteVertexAttributeRange,
    setVertexAttributeColorMap: dataStyleStore.setModelSurfacesEdgesRemoteVertexAttributeColorMap,
    setVertexAttributeNoDataColor:
      dataStyleStore.setModelSurfacesEdgesRemoteVertexAttributeNoDataColor,
  },
  Block: {
    visibility: dataStyleStore.modelBlockEdgesRemoteVisibility,
    width: dataStyleStore.modelBlockEdgesRemoteWidth,
    color: dataStyleStore.modelBlockEdgesRemoteColor,
    activeColoring: dataStyleStore.modelBlockEdgesRemoteActiveColoring,
    vertexAttributeName: dataStyleStore.modelBlockEdgesRemoteVertexAttributeName,
    vertexAttributeItem: dataStyleStore.modelBlockEdgesRemoteVertexAttributeItem,
    vertexAttributeRange: dataStyleStore.modelBlockEdgesRemoteVertexAttributeRange,
    vertexAttributeColorMap: dataStyleStore.modelBlockEdgesRemoteVertexAttributeColorMap,
    vertexAttributeNoDataColor: dataStyleStore.modelBlockEdgesRemoteVertexAttributeNoDataColor,
    setVisibility: dataStyleStore.setModelBlocksEdgesRemoteVisibility,
    setWidth: dataStyleStore.setModelBlocksEdgesRemoteWidth,
    setColor: dataStyleStore.setModelBlocksEdgesRemoteColor,
    setActiveColoring: dataStyleStore.setModelBlocksEdgesRemoteActiveColoring,
    setVertexAttributeName: dataStyleStore.setModelBlocksEdgesRemoteVertexAttributeName,
    setVertexAttributeItem: dataStyleStore.setModelBlocksEdgesRemoteVertexAttributeItem,
    setVertexAttributeRange: dataStyleStore.setModelBlocksEdgesRemoteVertexAttributeRange,
    setVertexAttributeColorMap: dataStyleStore.setModelBlocksEdgesRemoteVertexAttributeColorMap,
    setVertexAttributeNoDataColor:
      dataStyleStore.setModelBlocksEdgesRemoteVertexAttributeNoDataColor,
  },
};
type EdgesStyle = (typeof EDGES_STYLES)[ModelEdgesComponentType];

// Values are read from the first target, changes are applied to every target
const edgesStyle = computed<EdgesStyle | undefined>(() => {
  const [reference] = targets;
  return reference === undefined ? undefined : EDGES_STYLES[reference.componentType];
});
const allComponentIds = computed<ModelComponentId[]>(() =>
  targets.flatMap((target) => target.componentIds),
);

async function applyEdgesStyle(
  setter: (style: EdgesStyle, componentIds: NonEmptyArray<ModelComponentId>) => Promise<unknown>,
): Promise<void> {
  await Promise.all(
    targets.map(async (target) => {
      await setter(EDGES_STYLES[target.componentType], target.componentIds);
    }),
  );
  hybridViewerStore.remoteRender();
}

const visibility = computed<Visibility | undefined>({
  get: () => edgesStyle.value?.visibility(modelId, referenceComponentId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyEdgesStyle((style, ids) => style.setVisibility(modelId, ids, newValue));
  },
});

const width = computed<EdgeWidth | undefined>({
  get: () => edgesStyle.value?.width(modelId, referenceComponentId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyEdgesStyle((style, ids) => style.setWidth(modelId, ids, newValue));
  },
});

const activeColoring = computed<ColoringType | undefined>({
  get: () => edgesStyle.value?.activeColoring(modelId, referenceComponentId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyEdgesStyle((style, ids) => style.setActiveColoring(modelId, ids, newValue));
  },
});

const color = computed<ColorRGBA | undefined>({
  get: () => edgesStyle.value?.color(modelId, referenceComponentId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyEdgesStyle((style, ids) => style.setColor(modelId, ids, newValue));
  },
});

const vertexAttributeName = computed<AttributeName | undefined>({
  get: () => edgesStyle.value?.vertexAttributeName(modelId, referenceComponentId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyEdgesStyle((style, ids) => style.setVertexAttributeName(modelId, ids, newValue));
  },
});

const vertexAttributeItem = computed<AttributeItem | undefined>({
  get: () => edgesStyle.value?.vertexAttributeItem(modelId, referenceComponentId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyEdgesStyle((style, ids) => style.setVertexAttributeItem(modelId, ids, newValue));
  },
});

const vertexAttributeRange = computed<AttributeRange | undefined>({
  get: () => edgesStyle.value?.vertexAttributeRange(modelId, referenceComponentId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    const [minimum, maximum] = newValue;
    if (minimum === undefined || maximum === undefined) {
      return;
    }
    await applyEdgesStyle((style, ids) =>
      style.setVertexAttributeRange(modelId, ids, minimum, maximum),
    );
  },
});

const vertexAttributeColorMap = computed<AttributeColorMap | undefined, AttributeColorMap>({
  get: () => edgesStyle.value?.vertexAttributeColorMap(modelId, referenceComponentId),
  set: async (newValue) => {
    await applyEdgesStyle((style, ids) => style.setVertexAttributeColorMap(modelId, ids, newValue));
  },
});

const vertexAttributeNoDataColor = computed<ColorRGBA | undefined>({
  get: () => edgesStyle.value?.vertexAttributeNoDataColor(modelId, referenceComponentId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyEdgesStyle((style, ids) =>
      style.setVertexAttributeNoDataColor(modelId, ids, newValue),
    );
  },
});

const capabilities = {
  color: { available: true },
  textures: { available: false },
  vertex: { available: true },
  edge: { available: false },
  cell: { available: false },
  polygon: { available: false },
  polyhedron: { available: false },
};

const backSchemas = back_schemas.opengeodeweb_back;
const attributeSchemas = {
  vertex: {
    names: backSchemas.model_component_vertex_attribute_names,
    range: backSchemas.model_component_vertex_attribute_range,
  },
};
</script>

<template>
  <div class="mt-2" data-testid="modelComponentEdgesOptions">
    <VisibilitySwitch
      feature="dataStyle.visibility.edges"
      data-testid="modelComponentEdgesVisibilitySwitch"
      v-model="visibility"
    />
    <template v-if="visibility">
      <ViewerOptionsWidthSlider data-testid="modelComponentEdgesWidthSlider" v-model="width" />
      <ViewerOptionsColoringTypeSelector
        feature="dataStyle.coloring"
        :data-id="modelId"
        v-if="isNonEmpty(allComponentIds)"
        :componentIds="allComponentIds"
        v-model:coloring_style_key="activeColoring"
        v-model:color="color"
        v-model:vertex_attribute_name="vertexAttributeName"
        v-model:vertex_attribute_item="vertexAttributeItem"
        v-model:vertex_attribute_range="vertexAttributeRange"
        v-model:vertex_attribute_color_map="vertexAttributeColorMap"
        v-model:vertex_attribute_no_data_color="vertexAttributeNoDataColor"
        :capabilities="capabilities"
        :schemas="attributeSchemas"
      />
    </template>
  </div>
</template>
