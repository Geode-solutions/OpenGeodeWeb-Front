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
  Opacity,
} from "@geode/opengeodeweb-viewer/schema_types";
import {
  type RangesPerData,
  applyRangesPerData,
  useBatchStyle,
} from "@ogw_front/composables/batch_style";
import type { ColoringCapabilities } from "@ogw_front/types/props/viewer/options";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { Texture } from "@ogw_front/types/texture";
import ViewerOptionsColoringTypeSelector from "@ogw_front/components/Viewer/Options/ColoringTypeSelector.vue";
import { useBatchStyleModel } from "@ogw_front/composables/batch_style_model";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

const dataStyleStore = useDataStyleStore();
const hybridViewerStore = useHybridViewerStore();
const { applyBatchStyle } = useBatchStyle();

interface Props {
  dataId: MeshId;
  capabilities: ColoringCapabilities;
}
const { dataId, capabilities } = defineProps<Props>();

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
  () => dataId,
  (meshId) => dataStyleStore.meshPolygonsRemoteColor(meshId) as ColorRGBA | undefined,
  (meshId, value) => dataStyleStore.setMeshPolygonsRemoteColor(meshId, value),
);
const opacity = useBatchStyleModel<Opacity>(
  () => dataId,
  (meshId) => dataStyleStore.meshPolygonsRemoteOpacity(meshId),
  (meshId, value) => dataStyleStore.setMeshPolygonsRemoteOpacity(meshId, value),
);
const textures = useBatchStyleModel<Texture[]>(
  () => dataId,
  (meshId) => dataStyleStore.meshPolygonsRemoteTextures(meshId) as Texture[] | undefined,
  (meshId, value) => dataStyleStore.setMeshPolygonsRemoteTextures(meshId, value),
);

const vertex_attribute_name = computed<AttributeName | undefined>({
  get: () => dataStyleStore.meshPolygonsRemoteVertexAttributeName(dataId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      Promise.resolve(dataStyleStore.setMeshPolygonsRemoteVertexAttributeName(meshId, newValue)),
    );
    hybridViewerStore.remoteRender();
  },
});

const vertex_attribute_time_step = computed<AttributeTimeStep | undefined>({
  get: () => dataStyleStore.meshPolygonsRemoteVertexAttributeTimeStep(dataId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      Promise.resolve(
        dataStyleStore.setMeshPolygonsRemoteVertexAttributeTimeStep(meshId, newValue),
      ),
    );
    hybridViewerStore.remoteRender();
  },
});
const vertex_attribute_item = computed<AttributeItem>({
  get: () => dataStyleStore.meshPolygonsRemoteVertexAttributeItem(dataId),
  set: async (newValue) => {
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      Promise.resolve(dataStyleStore.setMeshPolygonsRemoteVertexAttributeItem(meshId, newValue)),
    );
    hybridViewerStore.remoteRender();
  },
});
const vertex_attribute_range = computed<AttributeRange>({
  get: () => dataStyleStore.meshPolygonsRemoteVertexAttributeRange(dataId),
  set: async (newValue) => {
    const [minimum, maximum] = newValue;
    if (minimum === undefined || maximum === undefined) {
      return;
    }
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      Promise.resolve(
        dataStyleStore.setMeshPolygonsRemoteVertexAttributeRange(meshId, minimum, maximum),
      ),
    );
    hybridViewerStore.remoteRender();
  },
});
const vertex_attribute_color_map = computed<AttributeColorMap | undefined, AttributeColorMap>({
  get: () => dataStyleStore.meshPolygonsRemoteVertexAttributeColorMap(dataId),
  set: async (newValue) => {
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      Promise.resolve(
        dataStyleStore.setMeshPolygonsRemoteVertexAttributeColorMap(meshId, newValue),
      ),
    );
    hybridViewerStore.remoteRender();
  },
});
const vertex_attribute_no_data_color = computed<ColorRGBA>({
  get: () => dataStyleStore.meshPolygonsRemoteVertexAttributeNoDataColor(dataId),
  set: async (newValue) => {
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      dataStyleStore.setMeshPolygonsRemoteVertexAttributeNoDataColor(meshId, newValue),
    );
    hybridViewerStore.remoteRender();
  },
});
const polygon_attribute_name = computed<AttributeName | undefined>({
  get: () => dataStyleStore.meshPolygonsRemotePolygonAttributeName(dataId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      Promise.resolve(dataStyleStore.setMeshPolygonsRemotePolygonAttributeName(meshId, newValue)),
    );
    hybridViewerStore.remoteRender();
  },
});

const polygon_attribute_time_step = computed<AttributeTimeStep | undefined>({
  get: () => dataStyleStore.meshPolygonsRemotePolygonAttributeTimeStep(dataId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      Promise.resolve(
        dataStyleStore.setMeshPolygonsRemotePolygonAttributeTimeStep(meshId, newValue),
      ),
    );
    hybridViewerStore.remoteRender();
  },
});
const polygon_attribute_item = computed<AttributeItem>({
  get: () => dataStyleStore.meshPolygonsRemotePolygonAttributeItem(dataId),
  set: async (newValue) => {
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      Promise.resolve(dataStyleStore.setMeshPolygonsRemotePolygonAttributeItem(meshId, newValue)),
    );
    hybridViewerStore.remoteRender();
  },
});
const polygon_attribute_range = computed<AttributeRange>({
  get: () => dataStyleStore.meshPolygonsRemotePolygonAttributeRange(dataId),
  set: async (newValue) => {
    const [minimum, maximum] = newValue;
    if (minimum === undefined || maximum === undefined) {
      return;
    }
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      Promise.resolve(
        dataStyleStore.setMeshPolygonsRemotePolygonAttributeRange(meshId, minimum, maximum),
      ),
    );
    hybridViewerStore.remoteRender();
  },
});
const polygon_attribute_color_map = computed<AttributeColorMap | undefined, AttributeColorMap>({
  get: () => dataStyleStore.meshPolygonsRemotePolygonAttributeColorMap(dataId),
  set: async (newValue) => {
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      Promise.resolve(
        dataStyleStore.setMeshPolygonsRemotePolygonAttributeColorMap(meshId, newValue),
      ),
    );
    hybridViewerStore.remoteRender();
  },
});
const polygon_attribute_no_data_color = computed<ColorRGBA>({
  get: () => dataStyleStore.meshPolygonsRemotePolygonAttributeNoDataColor(dataId),
  set: async (newValue) => {
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      dataStyleStore.setMeshPolygonsRemotePolygonAttributeNoDataColor(meshId, newValue),
    );
    hybridViewerStore.remoteRender();
  },
});

async function setVertexAttributeRangesPerData(ranges: RangesPerData): Promise<void> {
  await applyRangesPerData(ranges, (meshId, minimum, maximum) =>
    dataStyleStore.setMeshPolygonsRemoteVertexAttributeRange(meshId, minimum, maximum),
  );
  hybridViewerStore.remoteRender();
}

async function setPolygonAttributeRangesPerData(ranges: RangesPerData): Promise<void> {
  await applyRangesPerData(ranges, (meshId, minimum, maximum) =>
    dataStyleStore.setMeshPolygonsRemotePolygonAttributeRange(meshId, minimum, maximum),
  );
  hybridViewerStore.remoteRender();
}
</script>

<template>
  <ViewerOptionsColoringTypeSelector
    :data-id="dataId"
    v-model:coloring_style_key="coloringStyleKey"
    v-model:color="color"
    v-model:opacity="opacity"
    v-model:textures="textures"
    v-model:vertex_attribute_name="vertex_attribute_name"
    v-model:vertex_attribute_item="vertex_attribute_item"
    v-model:vertex_attribute_range="vertex_attribute_range"
    @vertex_attribute_ranges_per_data="setVertexAttributeRangesPerData"
    v-model:vertex_attribute_color_map="vertex_attribute_color_map"
    v-model:vertex_attribute_no_data_color="vertex_attribute_no_data_color"
    v-model:vertex_attribute_time_step="vertex_attribute_time_step"
    v-model:polygon_attribute_name="polygon_attribute_name"
    v-model:polygon_attribute_item="polygon_attribute_item"
    v-model:polygon_attribute_range="polygon_attribute_range"
    @polygon_attribute_ranges_per_data="setPolygonAttributeRangesPerData"
    v-model:polygon_attribute_color_map="polygon_attribute_color_map"
    v-model:polygon_attribute_no_data_color="polygon_attribute_no_data_color"
    v-model:polygon_attribute_time_step="polygon_attribute_time_step"
    :capabilities="capabilities"
  />
</template>
