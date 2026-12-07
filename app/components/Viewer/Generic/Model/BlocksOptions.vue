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
import type { BlockGeodeId, ModelId } from "@ogw_front/types/identifiers";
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
  blockGeodeId: BlockGeodeId | undefined;
  targetBlockGeodeIds: NonEmptyArray<BlockGeodeId>;
  collections: CollectionComponent[] | undefined;
  activeTab: TabName | undefined;
}
const { modelId, blockGeodeId, targetBlockGeodeIds, collections, activeTab } = defineProps<Props>();

const viewerId = useViewerId();
const dataStyleStore = useDataStyleStore(viewerId);
const hybridViewerStore = useHybridViewerStore(viewerId);

const referenceBlockGeodeId = computed<BlockGeodeId | undefined>(() =>
  collections ? targetBlockGeodeIds[0] : undefined,
);

const blockComponentIds = computed<NonEmptyArray<BlockGeodeId> | undefined>(() => {
  if (blockGeodeId === undefined) {
    return undefined;
  }
  return [blockGeodeId];
});

// Visibility
const blocksVisibility = computed<Visibility>({
  get: () => {
    if (collections) {
      return targetBlockGeodeIds.every((id) => dataStyleStore.modelBlockVisibility(modelId, id));
    }
    return dataStyleStore.modelComponentTypeVisibility(modelId, "Block");
  },
  set: async (newValue) => {
    await dataStyleStore.setModelBlocksVisibility(modelId, targetBlockGeodeIds, newValue);
    hybridViewerStore.remoteRender();
  },
});

const blockVisibility = computed<Visibility | undefined>({
  get: () => dataStyleStore.modelBlockVisibility(modelId, blockGeodeId) as boolean | undefined,
  set: async (newValue) => {
    if (newValue === undefined || blockGeodeId === undefined) {
      return;
    }
    await dataStyleStore.setModelBlocksVisibility(modelId, [blockGeodeId], newValue);
    hybridViewerStore.remoteRender();
  },
});

// Color
const blocksColor = computed<ColorRGBA | undefined>({
  get: () =>
    dataStyleStore.modelBlockColor(modelId, referenceBlockGeodeId.value) as ColorRGBA | undefined,
  set: async (color) => {
    await dataStyleStore.setModelBlocksColor(modelId, targetBlockGeodeIds, color);
    hybridViewerStore.remoteRender();
  },
});

const blockColor = computed<ColorRGBA | undefined>({
  get: () => dataStyleStore.modelBlockColor(modelId, blockGeodeId) as ColorRGBA | undefined,
  set: async (color) => {
    if (blockGeodeId === undefined) {
      return;
    }
    await dataStyleStore.setModelBlocksColor(modelId, [blockGeodeId], color);
    hybridViewerStore.remoteRender();
  },
});

const blocksActiveColoring = computed<ColoringType | undefined>({
  get: () =>
    dataStyleStore.modelBlockActiveColoring(modelId, referenceBlockGeodeId.value) as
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
          return dataStyleStore.setModelBlocksActiveColoring(
            modelId,
            childIds,
            coloringType,
            collection.id,
          );
        }),
      );
    } else {
      await dataStyleStore.setModelBlocksActiveColoring(modelId, targetBlockGeodeIds, coloringType);
    }
    hybridViewerStore.remoteRender();
  },
});

const blockActiveColoring = computed<ColoringType | undefined>({
  get: () =>
    dataStyleStore.modelBlockActiveColoring(modelId, blockGeodeId) as ColoringType | undefined,
  set: async (coloringType) => {
    if (blockGeodeId === undefined || typeof coloringType !== "string") {
      return;
    }
    await dataStyleStore.setModelBlocksActiveColoring(modelId, [blockGeodeId], coloringType);
    hybridViewerStore.remoteRender();
  },
});

// Group Attributes
const blocksVertexAttributeName = computed<AttributeName | undefined>({
  get: () => dataStyleStore.modelBlocksVertexAttributeName(modelId, referenceBlockGeodeId.value),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await dataStyleStore.setModelBlocksVertexAttributeName(modelId, targetBlockGeodeIds, newValue);
    hybridViewerStore.remoteRender();
  },
});

const blocksVertexAttributeTimeStep = computed<AttributeTimeStep | undefined>({
  get: () =>
    dataStyleStore.modelBlocksVertexAttributeTimeStep(modelId, referenceBlockGeodeId.value),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await dataStyleStore.setModelBlocksVertexAttributeTimeStep(
      modelId,
      targetBlockGeodeIds,
      newValue,
    );
    hybridViewerStore.remoteRender();
  },
});

const blocksVertexAttributeItem = computed<AttributeItem>({
  get: () => dataStyleStore.modelBlocksVertexAttributeItem(modelId, referenceBlockGeodeId.value),
  set: async (newValue) => {
    await dataStyleStore.setModelBlocksVertexAttributeItem(modelId, targetBlockGeodeIds, newValue);
    hybridViewerStore.remoteRender();
  },
});

const blocksVertexAttributeRange = computed<AttributeRange>({
  get: () => dataStyleStore.modelBlocksVertexAttributeRange(modelId, referenceBlockGeodeId.value),
  set: async (newValue) => {
    const [minimum, maximum] = newValue;
    if (minimum === undefined || maximum === undefined) {
      return;
    }
    await dataStyleStore.setModelBlocksVertexAttributeRange(
      modelId,
      targetBlockGeodeIds,
      minimum,
      maximum,
    );
    hybridViewerStore.remoteRender();
  },
});

const blocksVertexAttributeColorMap = computed<AttributeColorMap | undefined, AttributeColorMap>({
  get: () =>
    dataStyleStore.modelBlocksVertexAttributeColorMap(modelId, referenceBlockGeodeId.value),
  set: async (newValue) => {
    await dataStyleStore.setModelBlocksVertexAttributeColorMap(
      modelId,
      targetBlockGeodeIds,
      newValue,
    );
    hybridViewerStore.remoteRender();
  },
});

const blocksVertexAttributeNoDataColor = computed<ColorRGBA>({
  get: () =>
    dataStyleStore.modelBlocksVertexAttributeNoDataColor(modelId, referenceBlockGeodeId.value),
  set: async (newValue) => {
    await dataStyleStore.setModelBlocksVertexAttributeNoDataColor(
      modelId,
      targetBlockGeodeIds,
      newValue,
    );
    hybridViewerStore.remoteRender();
  },
});

const blocksPolyhedronAttributeName = computed<AttributeName | undefined>({
  get: () =>
    dataStyleStore.modelBlocksPolyhedronAttributeName(modelId, referenceBlockGeodeId.value),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    const applied = await dataStyleStore.setModelBlocksPolyhedronAttributeName(
      modelId,
      targetBlockGeodeIds,
      newValue,
    );
    if (applied) {
      hybridViewerStore.remoteRender();
    }
  },
});

const blocksPolyhedronAttributeTimeStep = computed<AttributeTimeStep | undefined>({
  get: () =>
    dataStyleStore.modelBlocksPolyhedronAttributeTimeStep(modelId, referenceBlockGeodeId.value),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    const applied = await dataStyleStore.setModelBlocksPolyhedronAttributeTimeStep(
      modelId,
      targetBlockGeodeIds,
      newValue,
    );
    if (applied) {
      hybridViewerStore.remoteRender();
    }
  },
});

const blocksPolyhedronAttributeItem = computed<AttributeItem>({
  get: () =>
    dataStyleStore.modelBlocksPolyhedronAttributeItem(modelId, referenceBlockGeodeId.value),
  set: async (newValue) => {
    const applied = await dataStyleStore.setModelBlocksPolyhedronAttributeItem(
      modelId,
      targetBlockGeodeIds,
      newValue,
    );
    if (applied) {
      hybridViewerStore.remoteRender();
    }
  },
});

const blocksPolyhedronAttributeRange = computed<AttributeRange>({
  get: () =>
    dataStyleStore.modelBlocksPolyhedronAttributeRange(modelId, referenceBlockGeodeId.value),
  set: async (newValue) => {
    const [minimum, maximum] = newValue;
    if (minimum === undefined || maximum === undefined) {
      return;
    }
    const applied = await dataStyleStore.setModelBlocksPolyhedronAttributeRange(
      modelId,
      targetBlockGeodeIds,
      minimum,
      maximum,
    );
    if (applied) {
      hybridViewerStore.remoteRender();
    }
  },
});

const blocksPolyhedronAttributeColorMap = computed<
  AttributeColorMap | undefined,
  AttributeColorMap
>({
  get: () =>
    dataStyleStore.modelBlocksPolyhedronAttributeColorMap(modelId, referenceBlockGeodeId.value),
  set: async (newValue) => {
    const applied = await dataStyleStore.setModelBlocksPolyhedronAttributeColorMap(
      modelId,
      targetBlockGeodeIds,
      newValue,
    );
    if (applied) {
      hybridViewerStore.remoteRender();
    }
  },
});

const blocksPolyhedronAttributeNoDataColor = computed<ColorRGBA>({
  get: () =>
    dataStyleStore.modelBlocksPolyhedronAttributeNoDataColor(modelId, referenceBlockGeodeId.value),
  set: async (newValue) => {
    const applied = await dataStyleStore.setModelBlocksPolyhedronAttributeNoDataColor(
      modelId,
      targetBlockGeodeIds,
      newValue,
    );
    if (applied) {
      hybridViewerStore.remoteRender();
    }
  },
});

// Individual Attributes
const vertexAttributeName = computed<AttributeName | undefined>({
  get: () => dataStyleStore.modelBlocksVertexAttributeName(modelId, blockGeodeId),
  set: async (newValue) => {
    if (blockGeodeId === undefined || newValue === undefined) {
      return;
    }
    await dataStyleStore.setModelBlocksVertexAttributeName(modelId, [blockGeodeId], newValue);
    hybridViewerStore.remoteRender();
  },
});

const vertexAttributeTimeStep = computed<AttributeTimeStep | undefined>({
  get: () => dataStyleStore.modelBlocksVertexAttributeTimeStep(modelId, blockGeodeId),
  set: async (newValue) => {
    if (blockGeodeId === undefined || newValue === undefined) {
      return;
    }
    await dataStyleStore.setModelBlocksVertexAttributeTimeStep(modelId, [blockGeodeId], newValue);
    hybridViewerStore.remoteRender();
  },
});

const vertexAttributeItem = computed<AttributeItem>({
  get: () => dataStyleStore.modelBlocksVertexAttributeItem(modelId, blockGeodeId),
  set: async (newValue) => {
    if (blockGeodeId === undefined) {
      return;
    }
    await dataStyleStore.setModelBlocksVertexAttributeItem(modelId, [blockGeodeId], newValue);
    hybridViewerStore.remoteRender();
  },
});

const vertexAttributeRange = computed<AttributeRange>({
  get: () => dataStyleStore.modelBlocksVertexAttributeRange(modelId, blockGeodeId),
  set: async (newValue) => {
    const [minimum, maximum] = newValue;
    if (blockGeodeId === undefined || minimum === undefined || maximum === undefined) {
      return;
    }
    await dataStyleStore.setModelBlocksVertexAttributeRange(
      modelId,
      [blockGeodeId],
      minimum,
      maximum,
    );
    hybridViewerStore.remoteRender();
  },
});

const vertexAttributeColorMap = computed<AttributeColorMap | undefined, AttributeColorMap>({
  get: () => dataStyleStore.modelBlocksVertexAttributeColorMap(modelId, blockGeodeId),
  set: async (newValue) => {
    if (blockGeodeId === undefined) {
      return;
    }
    await dataStyleStore.setModelBlocksVertexAttributeColorMap(modelId, [blockGeodeId], newValue);
    hybridViewerStore.remoteRender();
  },
});

const vertexAttributeNoDataColor = computed<ColorRGBA>({
  get: () => dataStyleStore.modelBlocksVertexAttributeNoDataColor(modelId, blockGeodeId),
  set: async (newValue) => {
    if (blockGeodeId === undefined) {
      return;
    }
    await dataStyleStore.setModelBlocksVertexAttributeNoDataColor(
      modelId,
      [blockGeodeId],
      newValue,
    );
    hybridViewerStore.remoteRender();
  },
});

const polyhedronAttributeName = computed<AttributeName | undefined>({
  get: () => dataStyleStore.modelBlocksPolyhedronAttributeName(modelId, blockGeodeId),
  set: async (newValue) => {
    if (blockGeodeId === undefined || newValue === undefined) {
      return;
    }
    const applied = await dataStyleStore.setModelBlocksPolyhedronAttributeName(
      modelId,
      [blockGeodeId],
      newValue,
    );
    if (applied) {
      hybridViewerStore.remoteRender();
    }
  },
});

const polyhedronAttributeTimeStep = computed<AttributeTimeStep | undefined>({
  get: () => dataStyleStore.modelBlocksPolyhedronAttributeTimeStep(modelId, blockGeodeId),
  set: async (newValue) => {
    if (blockGeodeId === undefined || newValue === undefined) {
      return;
    }
    const applied = await dataStyleStore.setModelBlocksPolyhedronAttributeTimeStep(
      modelId,
      [blockGeodeId],
      newValue,
    );
    if (applied) {
      hybridViewerStore.remoteRender();
    }
  },
});

const polyhedronAttributeItem = computed<AttributeItem>({
  get: () => dataStyleStore.modelBlocksPolyhedronAttributeItem(modelId, blockGeodeId),
  set: async (newValue) => {
    if (blockGeodeId === undefined) {
      return;
    }
    const applied = await dataStyleStore.setModelBlocksPolyhedronAttributeItem(
      modelId,
      [blockGeodeId],
      newValue,
    );
    if (applied) {
      hybridViewerStore.remoteRender();
    }
  },
});

const polyhedronAttributeRange = computed<AttributeRange>({
  get: () => dataStyleStore.modelBlocksPolyhedronAttributeRange(modelId, blockGeodeId),
  set: async (newValue) => {
    const [minimum, maximum] = newValue;
    if (blockGeodeId === undefined || minimum === undefined || maximum === undefined) {
      return;
    }
    const applied = await dataStyleStore.setModelBlocksPolyhedronAttributeRange(
      modelId,
      [blockGeodeId],
      minimum,
      maximum,
    );
    if (applied) {
      hybridViewerStore.remoteRender();
    }
  },
});

const polyhedronAttributeColorMap = computed<AttributeColorMap | undefined, AttributeColorMap>({
  get: () => dataStyleStore.modelBlocksPolyhedronAttributeColorMap(modelId, blockGeodeId),
  set: async (newValue) => {
    if (blockGeodeId === undefined) {
      return;
    }
    const applied = await dataStyleStore.setModelBlocksPolyhedronAttributeColorMap(
      modelId,
      [blockGeodeId],
      newValue,
    );
    if (applied) {
      hybridViewerStore.remoteRender();
    }
  },
});

const polyhedronAttributeNoDataColor = computed<ColorRGBA>({
  get: () => dataStyleStore.modelBlocksPolyhedronAttributeNoDataColor(modelId, blockGeodeId),
  set: async (newValue) => {
    if (blockGeodeId === undefined) {
      return;
    }
    const applied = await dataStyleStore.setModelBlocksPolyhedronAttributeNoDataColor(
      modelId,
      [blockGeodeId],
      newValue,
    );
    if (applied) {
      hybridViewerStore.remoteRender();
    }
  },
});

const capabilities = {
  color: { available: true },
  textures: { available: false },
  vertex: { available: true },
  edge: { available: false },
  cell: { available: false },
  polygon: { available: false },
  polyhedron: { available: true },
};

const backSchemas = back_schemas.opengeodeweb_back;
const attributeSchemas = {
  vertex: {
    names: backSchemas.model_component_vertex_attribute_names,
    range: backSchemas.model_component_vertex_attribute_range,
  },
  polyhedron: {
    names: backSchemas.model_component_polyhedron_attribute_names,
    range: backSchemas.model_component_polyhedron_attribute_range,
  },
};
</script>

<template>
  <div v-show="!activeTab || activeTab === 'type'" data-testid="modelComponentTypeOptions">
    <VisibilitySwitch data-testid="modelBlocksVisibilitySwitch" v-model="blocksVisibility" />
    <ViewerOptionsColoringTypeSelector
      :data-id="modelId"
      :componentIds="targetBlockGeodeIds"
      v-model:coloring_style_key="blocksActiveColoring"
      v-model:color="blocksColor"
      v-model:vertex_attribute_name="blocksVertexAttributeName"
      v-model:vertex_attribute_item="blocksVertexAttributeItem"
      v-model:vertex_attribute_range="blocksVertexAttributeRange"
      v-model:vertex_attribute_color_map="blocksVertexAttributeColorMap"
      v-model:vertex_attribute_no_data_color="blocksVertexAttributeNoDataColor"
      v-model:vertex_attribute_time_step="blocksVertexAttributeTimeStep"
      v-model:polyhedron_attribute_name="blocksPolyhedronAttributeName"
      v-model:polyhedron_attribute_item="blocksPolyhedronAttributeItem"
      v-model:polyhedron_attribute_range="blocksPolyhedronAttributeRange"
      v-model:polyhedron_attribute_color_map="blocksPolyhedronAttributeColorMap"
      v-model:polyhedron_attribute_no_data_color="blocksPolyhedronAttributeNoDataColor"
      v-model:polyhedron_attribute_time_step="blocksPolyhedronAttributeTimeStep"
      :capabilities="capabilities"
      :schemas="attributeSchemas"
      :allowRandom="true"
    />
  </div>

  <div
    v-if="blockGeodeId"
    v-show="!activeTab || activeTab === 'component'"
    data-testid="modelComponentOptions"
  >
    <VisibilitySwitch v-model="blockVisibility" />
    <ViewerOptionsColoringTypeSelector
      :data-id="modelId"
      v-if="blockComponentIds"
      :componentIds="blockComponentIds"
      v-model:coloring_style_key="blockActiveColoring"
      v-model:color="blockColor"
      v-model:vertex_attribute_name="vertexAttributeName"
      v-model:vertex_attribute_item="vertexAttributeItem"
      v-model:vertex_attribute_range="vertexAttributeRange"
      v-model:vertex_attribute_color_map="vertexAttributeColorMap"
      v-model:vertex_attribute_no_data_color="vertexAttributeNoDataColor"
      v-model:vertex_attribute_time_step="vertexAttributeTimeStep"
      v-model:polyhedron_attribute_name="polyhedronAttributeName"
      v-model:polyhedron_attribute_item="polyhedronAttributeItem"
      v-model:polyhedron_attribute_range="polyhedronAttributeRange"
      v-model:polyhedron_attribute_color_map="polyhedronAttributeColorMap"
      v-model:polyhedron_attribute_no_data_color="polyhedronAttributeNoDataColor"
      v-model:polyhedron_attribute_time_step="polyhedronAttributeTimeStep"
      :capabilities="capabilities"
      :schemas="attributeSchemas"
      :allowRandom="true"
    />
  </div>
</template>
