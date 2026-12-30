<script setup lang="ts">
import type { ColorRGBA, Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import type { ColoringCapabilities } from "@ogw_front/types/props/viewer/options";
import type { ColoringType } from "@ogw_front/types/attribute";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { Texture } from "@ogw_front/types/texture";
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
  capabilities: ColoringCapabilities;
}
const { viewerId, dataId, capabilities } = defineProps<Props>();

const dataStyleStore = useDataStyleStore(viewerId);
const hybridViewerStore = useHybridViewerStore(viewerId);
const { applyBatchStyle } = useBatchStyle(viewerId);

const coloringStyleKey = computed<ColoringType>({
  get: () => dataStyleStore.meshPolygonsRemoteActiveColoring(dataId),
  set: async (newValue) => {
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      dataStyleStore.setMeshPolygonsRemoteActiveColoring(meshId, newValue),
    );
    hybridViewerStore.remoteRender();
  },
});
const color = useBatchStyleModel<ColorRGBA>(
  viewerId,
  () => dataId,
  (meshId) => dataStyleStore.meshPolygonsRemoteColor(meshId) as ColorRGBA | undefined,
  (meshId, value) => dataStyleStore.setMeshPolygonsRemoteColor(meshId, value),
);
const opacity = useBatchStyleModel<Opacity>(
  viewerId,
  () => dataId,
  (meshId) => dataStyleStore.meshPolygonsRemoteOpacity(meshId),
  (meshId, value) => dataStyleStore.setMeshPolygonsRemoteOpacity(meshId, value),
);
const textures = useBatchStyleModel<Texture[]>(
  viewerId,
  () => dataId,
  (meshId) => dataStyleStore.meshPolygonsRemoteTextures(meshId) as Texture[] | undefined,
  (meshId, value) => dataStyleStore.setMeshPolygonsRemoteTextures(meshId, value),
);

const vertexAttribute = useBatchAttributeStyle(viewerId, () => dataId, {
  name: dataStyleStore.meshPolygonsRemoteVertexAttributeName,
  setName: dataStyleStore.setMeshPolygonsRemoteVertexAttributeName,
  timeStep: dataStyleStore.meshPolygonsRemoteVertexAttributeTimeStep,
  setTimeStep: dataStyleStore.setMeshPolygonsRemoteVertexAttributeTimeStep,
  item: dataStyleStore.meshPolygonsRemoteVertexAttributeItem,
  setItem: dataStyleStore.setMeshPolygonsRemoteVertexAttributeItem,
  range: dataStyleStore.meshPolygonsRemoteVertexAttributeRange,
  setRange: dataStyleStore.setMeshPolygonsRemoteVertexAttributeRange,
  colorMap: dataStyleStore.meshPolygonsRemoteVertexAttributeColorMap,
  setColorMap: dataStyleStore.setMeshPolygonsRemoteVertexAttributeColorMap,
  noDataColor: dataStyleStore.meshPolygonsRemoteVertexAttributeNoDataColor,
  setNoDataColor: dataStyleStore.setMeshPolygonsRemoteVertexAttributeNoDataColor,
});
const polygonAttribute = useBatchAttributeStyle(viewerId, () => dataId, {
  name: dataStyleStore.meshPolygonsRemotePolygonAttributeName,
  setName: dataStyleStore.setMeshPolygonsRemotePolygonAttributeName,
  timeStep: dataStyleStore.meshPolygonsRemotePolygonAttributeTimeStep,
  setTimeStep: dataStyleStore.setMeshPolygonsRemotePolygonAttributeTimeStep,
  item: dataStyleStore.meshPolygonsRemotePolygonAttributeItem,
  setItem: dataStyleStore.setMeshPolygonsRemotePolygonAttributeItem,
  range: dataStyleStore.meshPolygonsRemotePolygonAttributeRange,
  setRange: dataStyleStore.setMeshPolygonsRemotePolygonAttributeRange,
  colorMap: dataStyleStore.meshPolygonsRemotePolygonAttributeColorMap,
  setColorMap: dataStyleStore.setMeshPolygonsRemotePolygonAttributeColorMap,
  noDataColor: dataStyleStore.meshPolygonsRemotePolygonAttributeNoDataColor,
  setNoDataColor: dataStyleStore.setMeshPolygonsRemotePolygonAttributeNoDataColor,
});
</script>

<template>
  <ViewerOptionsColoringTypeSelector
    feature="dataStyle.coloring"
    :data-id="dataId"
    v-model:coloring_style_key="coloringStyleKey"
    v-model:color="color"
    v-model:opacity="opacity"
    v-model:textures="textures"
    v-model:vertex_attribute_name="vertexAttribute.name"
    v-model:vertex_attribute_item="vertexAttribute.item"
    v-model:vertex_attribute_range="vertexAttribute.range"
    @vertex_attribute_ranges_per_data="vertexAttribute.setRangesPerData"
    v-model:vertex_attribute_color_map="vertexAttribute.colorMap"
    v-model:vertex_attribute_no_data_color="vertexAttribute.noDataColor"
    v-model:vertex_attribute_time_step="vertexAttribute.timeStep"
    v-model:polygon_attribute_name="polygonAttribute.name"
    v-model:polygon_attribute_item="polygonAttribute.item"
    v-model:polygon_attribute_range="polygonAttribute.range"
    @polygon_attribute_ranges_per_data="polygonAttribute.setRangesPerData"
    v-model:polygon_attribute_color_map="polygonAttribute.colorMap"
    v-model:polygon_attribute_no_data_color="polygonAttribute.noDataColor"
    v-model:polygon_attribute_time_step="polygonAttribute.timeStep"
    :capabilities="capabilities"
  />
</template>
