<script setup lang="ts">
import type { ColorRGBA, Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import type { ColoringType } from "@ogw_front/types/attribute";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import ViewerOptionsColoringTypeSelector from "@ogw_front/components/Viewer/Options/ColoringTypeSelector.vue";
import { useBatchAttributeStyle } from "@ogw_front/composables/batch_attribute_style";
import { useBatchStyle } from "@ogw_front/composables/batch_style";
import { useBatchStyleModel } from "@ogw_front/composables/batch_style_model";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

interface Props {
  viewerId: ViewerId;
  dataId: MeshId;
}
const { viewerId, dataId } = defineProps<Props>();

const dataStyleStore = useDataStyleStore(viewerId);
const hybridViewerStore = useHybridViewerStore(viewerId);
const { applyBatchStyle } = useBatchStyle(viewerId);

const coloringStyleKey = computed<ColoringType>({
  get: () => dataStyleStore.meshPolyhedraRemoteActiveColoring(dataId),
  set: async (newValue) => {
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      dataStyleStore.setMeshPolyhedraRemoteActiveColoring(meshId, newValue),
    );
    hybridViewerStore.remoteRender();
  },
});
const color = useBatchStyleModel<ColorRGBA>(
  viewerId,
  () => dataId,
  (meshId) => dataStyleStore.meshPolyhedraRemoteColor(meshId) as ColorRGBA | undefined,
  (meshId, value) => dataStyleStore.setMeshPolyhedraRemoteColor(meshId, value),
);
const opacity = useBatchStyleModel<Opacity>(
  viewerId,
  () => dataId,
  (meshId) => dataStyleStore.meshPolyhedraRemoteOpacity(meshId),
  (meshId, value) => dataStyleStore.setMeshPolyhedraRemoteOpacity(meshId, value),
);
const vertexAttribute = useBatchAttributeStyle(viewerId, () => dataId, {
  name: dataStyleStore.meshPolyhedraRemoteVertexAttributeName,
  setName: dataStyleStore.setMeshPolyhedraRemoteVertexAttributeName,
  timeStep: dataStyleStore.meshPolyhedraRemoteVertexAttributeTimeStep,
  setTimeStep: dataStyleStore.setMeshPolyhedraRemoteVertexAttributeTimeStep,
  item: dataStyleStore.meshPolyhedraRemoteVertexAttributeItem,
  setItem: dataStyleStore.setMeshPolyhedraRemoteVertexAttributeItem,
  range: dataStyleStore.meshPolyhedraRemoteVertexAttributeRange,
  setRange: dataStyleStore.setMeshPolyhedraRemoteVertexAttributeRange,
  colorMap: dataStyleStore.meshPolyhedraRemoteVertexAttributeColorMap,
  setColorMap: dataStyleStore.setMeshPolyhedraRemoteVertexAttributeColorMap,
  noDataColor: dataStyleStore.meshPolyhedraRemoteVertexAttributeNoDataColor,
  setNoDataColor: dataStyleStore.setMeshPolyhedraRemoteVertexAttributeNoDataColor,
});
const polyhedronAttribute = useBatchAttributeStyle(viewerId, () => dataId, {
  name: dataStyleStore.meshPolyhedraRemotePolyhedronAttributeName,
  setName: dataStyleStore.setMeshPolyhedraRemotePolyhedronAttributeName,
  timeStep: dataStyleStore.meshPolyhedraRemotePolyhedronAttributeTimeStep,
  setTimeStep: dataStyleStore.setMeshPolyhedraRemotePolyhedronAttributeTimeStep,
  item: dataStyleStore.meshPolyhedraRemotePolyhedronAttributeItem,
  setItem: dataStyleStore.setMeshPolyhedraRemotePolyhedronAttributeItem,
  range: dataStyleStore.meshPolyhedraRemotePolyhedronAttributeRange,
  setRange: dataStyleStore.setMeshPolyhedraRemotePolyhedronAttributeRange,
  colorMap: dataStyleStore.meshPolyhedraRemotePolyhedronAttributeColorMap,
  setColorMap: dataStyleStore.setMeshPolyhedraRemotePolyhedronAttributeColorMap,
  noDataColor: dataStyleStore.meshPolyhedraRemotePolyhedronAttributeNoDataColor,
  setNoDataColor: dataStyleStore.setMeshPolyhedraRemotePolyhedronAttributeNoDataColor,
});
</script>

<template>
  <ViewerOptionsColoringTypeSelector
    feature="dataStyle.coloring"
    :data-id="dataId"
    v-model:coloring_style_key="coloringStyleKey"
    v-model:color="color"
    v-model:opacity="opacity"
    v-model:vertex_attribute_name="vertexAttribute.name"
    v-model:vertex_attribute_item="vertexAttribute.item"
    v-model:vertex_attribute_range="vertexAttribute.range"
    @vertex_attribute_ranges_per_data="vertexAttribute.setRangesPerData"
    v-model:vertex_attribute_color_map="vertexAttribute.colorMap"
    v-model:vertex_attribute_no_data_color="vertexAttribute.noDataColor"
    v-model:vertex_attribute_time_step="vertexAttribute.timeStep"
    v-model:polyhedron_attribute_name="polyhedronAttribute.name"
    v-model:polyhedron_attribute_item="polyhedronAttribute.item"
    v-model:polyhedron_attribute_range="polyhedronAttribute.range"
    @polyhedron_attribute_ranges_per_data="polyhedronAttribute.setRangesPerData"
    v-model:polyhedron_attribute_color_map="polyhedronAttribute.colorMap"
    v-model:polyhedron_attribute_no_data_color="polyhedronAttribute.noDataColor"
    v-model:polyhedron_attribute_time_step="polyhedronAttribute.timeStep"
    :capabilities="{
      vertex: { available: true, hasColorMap: true },
      polyhedron: { available: true, hasColorMap: true },
    }"
  />
</template>
