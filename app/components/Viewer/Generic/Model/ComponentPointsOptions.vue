<script setup lang="ts">
import type { AttributeColorMap, AttributeRange, ColoringType } from "@ogw_front/types/attribute";
import type {
  AttributeItem,
  AttributeName,
  ColorRGBA,
  PointSize,
  Visibility,
} from "@geode/opengeodeweb-viewer/schema_types";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type {
  ModelPointsComponentType,
  ModelPointsTarget,
} from "@ogw_front/types/props/viewer/generic_model";
import { type NonEmptyArray, isNonEmpty } from "@ogw_front/utils/arrays";
import { MODEL_VERTEX_COLORING } from "@ogw_front/utils/model_component_coloring";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import ViewerOptionsColoringTypeSelector from "@ogw_front/components/Viewer/Options/ColoringTypeSelector.vue";
import ViewerOptionsSizeSlider from "@ogw_front/components/Viewer/Options/Sliders/Size.vue";
import VisibilitySwitch from "@ogw_front/components/Viewer/Options/VisibilitySwitch.vue";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

interface Props {
  viewerId: ViewerId;
  modelId: ModelId;
  targets: ModelPointsTarget[];
  referenceComponentId?: ModelComponentId;
}
const { viewerId, modelId, targets, referenceComponentId = undefined } = defineProps<Props>();

const dataStyleStore = useDataStyleStore(viewerId);
const hybridViewerStore = useHybridViewerStore(viewerId);

// Each component type exposes its own points functions in the data style store
const POINTS_STYLES = {
  Surface: {
    visibility: dataStyleStore.modelSurfacePointsRemoteVisibility,
    size: dataStyleStore.modelSurfacePointsRemoteSize,
    color: dataStyleStore.modelSurfacePointsRemoteColor,
    activeColoring: dataStyleStore.modelSurfacePointsRemoteActiveColoring,
    vertexAttributeName: dataStyleStore.modelSurfacePointsRemoteVertexAttributeName,
    vertexAttributeItem: dataStyleStore.modelSurfacePointsRemoteVertexAttributeItem,
    vertexAttributeRange: dataStyleStore.modelSurfacePointsRemoteVertexAttributeRange,
    vertexAttributeColorMap: dataStyleStore.modelSurfacePointsRemoteVertexAttributeColorMap,
    vertexAttributeNoDataColor: dataStyleStore.modelSurfacePointsRemoteVertexAttributeNoDataColor,
    setVisibility: dataStyleStore.setModelSurfacesPointsRemoteVisibility,
    setSize: dataStyleStore.setModelSurfacesPointsRemoteSize,
    setColor: dataStyleStore.setModelSurfacesPointsRemoteColor,
    setActiveColoring: dataStyleStore.setModelSurfacesPointsRemoteActiveColoring,
    setVertexAttributeName: dataStyleStore.setModelSurfacesPointsRemoteVertexAttributeName,
    setVertexAttributeItem: dataStyleStore.setModelSurfacesPointsRemoteVertexAttributeItem,
    setVertexAttributeRange: dataStyleStore.setModelSurfacesPointsRemoteVertexAttributeRange,
    setVertexAttributeColorMap: dataStyleStore.setModelSurfacesPointsRemoteVertexAttributeColorMap,
    setVertexAttributeNoDataColor:
      dataStyleStore.setModelSurfacesPointsRemoteVertexAttributeNoDataColor,
  },
  Line: {
    visibility: dataStyleStore.modelLinePointsRemoteVisibility,
    size: dataStyleStore.modelLinePointsRemoteSize,
    color: dataStyleStore.modelLinePointsRemoteColor,
    activeColoring: dataStyleStore.modelLinePointsRemoteActiveColoring,
    vertexAttributeName: dataStyleStore.modelLinePointsRemoteVertexAttributeName,
    vertexAttributeItem: dataStyleStore.modelLinePointsRemoteVertexAttributeItem,
    vertexAttributeRange: dataStyleStore.modelLinePointsRemoteVertexAttributeRange,
    vertexAttributeColorMap: dataStyleStore.modelLinePointsRemoteVertexAttributeColorMap,
    vertexAttributeNoDataColor: dataStyleStore.modelLinePointsRemoteVertexAttributeNoDataColor,
    setVisibility: dataStyleStore.setModelLinesPointsRemoteVisibility,
    setSize: dataStyleStore.setModelLinesPointsRemoteSize,
    setColor: dataStyleStore.setModelLinesPointsRemoteColor,
    setActiveColoring: dataStyleStore.setModelLinesPointsRemoteActiveColoring,
    setVertexAttributeName: dataStyleStore.setModelLinesPointsRemoteVertexAttributeName,
    setVertexAttributeItem: dataStyleStore.setModelLinesPointsRemoteVertexAttributeItem,
    setVertexAttributeRange: dataStyleStore.setModelLinesPointsRemoteVertexAttributeRange,
    setVertexAttributeColorMap: dataStyleStore.setModelLinesPointsRemoteVertexAttributeColorMap,
    setVertexAttributeNoDataColor:
      dataStyleStore.setModelLinesPointsRemoteVertexAttributeNoDataColor,
  },
  Block: {
    visibility: dataStyleStore.modelBlockPointsRemoteVisibility,
    size: dataStyleStore.modelBlockPointsRemoteSize,
    color: dataStyleStore.modelBlockPointsRemoteColor,
    activeColoring: dataStyleStore.modelBlockPointsRemoteActiveColoring,
    vertexAttributeName: dataStyleStore.modelBlockPointsRemoteVertexAttributeName,
    vertexAttributeItem: dataStyleStore.modelBlockPointsRemoteVertexAttributeItem,
    vertexAttributeRange: dataStyleStore.modelBlockPointsRemoteVertexAttributeRange,
    vertexAttributeColorMap: dataStyleStore.modelBlockPointsRemoteVertexAttributeColorMap,
    vertexAttributeNoDataColor: dataStyleStore.modelBlockPointsRemoteVertexAttributeNoDataColor,
    setVisibility: dataStyleStore.setModelBlocksPointsRemoteVisibility,
    setSize: dataStyleStore.setModelBlocksPointsRemoteSize,
    setColor: dataStyleStore.setModelBlocksPointsRemoteColor,
    setActiveColoring: dataStyleStore.setModelBlocksPointsRemoteActiveColoring,
    setVertexAttributeName: dataStyleStore.setModelBlocksPointsRemoteVertexAttributeName,
    setVertexAttributeItem: dataStyleStore.setModelBlocksPointsRemoteVertexAttributeItem,
    setVertexAttributeRange: dataStyleStore.setModelBlocksPointsRemoteVertexAttributeRange,
    setVertexAttributeColorMap: dataStyleStore.setModelBlocksPointsRemoteVertexAttributeColorMap,
    setVertexAttributeNoDataColor:
      dataStyleStore.setModelBlocksPointsRemoteVertexAttributeNoDataColor,
  },
};
type PointsStyle = (typeof POINTS_STYLES)[ModelPointsComponentType];

// Values are read from the first target, changes are applied to every target
const pointsStyle = computed<PointsStyle | undefined>(() => {
  const [reference] = targets;
  return reference === undefined ? undefined : POINTS_STYLES[reference.componentType];
});
const allComponentIds = computed(() => targets.flatMap((target) => target.componentIds));

async function applyPointsStyle(
  setter: (style: PointsStyle, componentIds: NonEmptyArray<ModelComponentId>) => Promise<unknown>,
): Promise<void> {
  await Promise.all(
    targets.map(async (target) => {
      await setter(POINTS_STYLES[target.componentType], target.componentIds);
    }),
  );
  hybridViewerStore.remoteRender();
}

const visibility = computed<Visibility | undefined>({
  get: () => pointsStyle.value?.visibility(modelId, referenceComponentId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyPointsStyle((style, ids) => style.setVisibility(modelId, ids, newValue));
  },
});

const size = computed<PointSize | undefined>({
  get: () => pointsStyle.value?.size(modelId, referenceComponentId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyPointsStyle((style, ids) => style.setSize(modelId, ids, newValue));
  },
});

const activeColoring = computed<ColoringType | undefined>({
  get: () => pointsStyle.value?.activeColoring(modelId, referenceComponentId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyPointsStyle((style, ids) => style.setActiveColoring(modelId, ids, newValue));
  },
});

const color = computed<ColorRGBA | undefined>({
  get: () => pointsStyle.value?.color(modelId, referenceComponentId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyPointsStyle((style, ids) => style.setColor(modelId, ids, newValue));
  },
});

const vertexAttributeName = computed<AttributeName | undefined>({
  get: () => pointsStyle.value?.vertexAttributeName(modelId, referenceComponentId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyPointsStyle((style, ids) => style.setVertexAttributeName(modelId, ids, newValue));
  },
});

const vertexAttributeItem = computed<AttributeItem | undefined>({
  get: () => pointsStyle.value?.vertexAttributeItem(modelId, referenceComponentId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyPointsStyle((style, ids) => style.setVertexAttributeItem(modelId, ids, newValue));
  },
});

const vertexAttributeRange = computed<AttributeRange | undefined>({
  get: () => pointsStyle.value?.vertexAttributeRange(modelId, referenceComponentId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    const [minimum, maximum] = newValue;
    if (minimum === undefined || maximum === undefined) {
      return;
    }
    await applyPointsStyle((style, ids) =>
      style.setVertexAttributeRange(modelId, ids, minimum, maximum),
    );
  },
});

const vertexAttributeColorMap = computed<AttributeColorMap | undefined, AttributeColorMap>({
  get: () => pointsStyle.value?.vertexAttributeColorMap(modelId, referenceComponentId),
  set: async (newValue) => {
    await applyPointsStyle((style, ids) =>
      style.setVertexAttributeColorMap(modelId, ids, newValue),
    );
  },
});

const vertexAttributeNoDataColor = computed<ColorRGBA | undefined>({
  get: () => pointsStyle.value?.vertexAttributeNoDataColor(modelId, referenceComponentId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyPointsStyle((style, ids) =>
      style.setVertexAttributeNoDataColor(modelId, ids, newValue),
    );
  },
});

const { capabilities, schemas: attributeSchemas } = MODEL_VERTEX_COLORING;
</script>

<template>
  <div class="mt-2" data-testid="modelComponentPointsOptions">
    <VisibilitySwitch
      feature="dataStyle.visibility.points"
      data-testid="modelComponentPointsVisibilitySwitch"
      v-model="visibility"
    />
    <template v-if="visibility">
      <ViewerOptionsSizeSlider data-testid="modelComponentPointsSizeSlider" v-model="size" />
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
