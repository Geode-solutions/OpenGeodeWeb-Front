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
import type { MeshId } from "@ogw_front/types/identifiers";
import type { Texture } from "@ogw_front/types/texture";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import ViewerOptionsColoringTypeSelector from "@ogw_front/components/Viewer/Options/ColoringTypeSelector.vue";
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
  get: () => dataStyleStore.meshCellsRemoteActiveColoring(dataId),
  set: async (newValue) => {
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      dataStyleStore.setMeshCellsRemoteActiveColoring(meshId, newValue),
    );
    hybridViewerStore.remoteRender();
  },
});
const color = useBatchStyleModel<ColorRGBA>(
  viewerId,
  () => dataId,
  (meshId) => dataStyleStore.meshCellsRemoteColor(meshId) as ColorRGBA | undefined,
  (meshId, value) => dataStyleStore.setMeshCellsRemoteColor(meshId, value),
);
const opacity = useBatchStyleModel<Opacity>(
  viewerId,
  () => dataId,
  (meshId) => dataStyleStore.meshCellsRemoteOpacity(meshId),
  (meshId, value) => dataStyleStore.setMeshCellsRemoteOpacity(meshId, value),
);
const textures = useBatchStyleModel<Texture[]>(
  viewerId,
  () => dataId,
  (meshId) => dataStyleStore.meshCellsRemoteTextures(meshId) as Texture[] | undefined,
  (meshId, value) => dataStyleStore.setMeshCellsRemoteTextures(meshId, value),
);

const vertex_attribute_name = computed<AttributeName | undefined>({
  get: () => dataStyleStore.meshCellsRemoteVertexAttributeName(dataId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      Promise.resolve(dataStyleStore.setMeshCellsRemoteVertexAttributeName(meshId, newValue)),
    );
    hybridViewerStore.remoteRender();
  },
});

const vertex_attribute_time_step = computed<AttributeTimeStep | undefined>({
  get: () => dataStyleStore.meshCellsRemoteVertexAttributeTimeStep(dataId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      Promise.resolve(dataStyleStore.setMeshCellsRemoteVertexAttributeTimeStep(meshId, newValue)),
    );
    hybridViewerStore.remoteRender();
  },
});
const vertex_attribute_item = computed<AttributeItem>({
  get: () => dataStyleStore.meshCellsRemoteVertexAttributeItem(dataId),
  set: async (newValue) => {
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      Promise.resolve(dataStyleStore.setMeshCellsRemoteVertexAttributeItem(meshId, newValue)),
    );
    hybridViewerStore.remoteRender();
  },
});
const vertex_attribute_range = computed<AttributeRange>({
  get: () => dataStyleStore.meshCellsRemoteVertexAttributeRange(dataId),
  set: async (newValue) => {
    const [minimum, maximum] = newValue;
    if (minimum === undefined || maximum === undefined) {
      return;
    }
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      dataStyleStore.setMeshCellsRemoteVertexAttributeRange(meshId, minimum, maximum),
    );
    hybridViewerStore.remoteRender();
  },
});
const vertex_attribute_color_map = computed<AttributeColorMap | undefined, AttributeColorMap>({
  get: () => dataStyleStore.meshCellsRemoteVertexAttributeColorMap(dataId),
  set: async (newValue) => {
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      Promise.resolve(dataStyleStore.setMeshCellsRemoteVertexAttributeColorMap(meshId, newValue)),
    );
    hybridViewerStore.remoteRender();
  },
});
const vertex_attribute_no_data_color = computed<ColorRGBA>({
  get: () => dataStyleStore.meshCellsRemoteVertexAttributeNoDataColor(dataId),
  set: async (newValue) => {
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      dataStyleStore.setMeshCellsRemoteVertexAttributeNoDataColor(meshId, newValue),
    );
    hybridViewerStore.remoteRender();
  },
});
const cell_attribute_name = computed<AttributeName | undefined>({
  get: () => dataStyleStore.meshCellsRemoteCellAttributeName(dataId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      Promise.resolve(dataStyleStore.setMeshCellsRemoteCellAttributeName(meshId, newValue)),
    );
    hybridViewerStore.remoteRender();
  },
});

const cell_attribute_time_step = computed<AttributeTimeStep | undefined>({
  get: () => dataStyleStore.meshCellsRemoteCellAttributeTimeStep(dataId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      Promise.resolve(dataStyleStore.setMeshCellsRemoteCellAttributeTimeStep(meshId, newValue)),
    );
    hybridViewerStore.remoteRender();
  },
});
const cell_attribute_item = computed<AttributeItem>({
  get: () => dataStyleStore.meshCellsRemoteCellAttributeItem(dataId),
  set: async (newValue) => {
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      Promise.resolve(dataStyleStore.setMeshCellsRemoteCellAttributeItem(meshId, newValue)),
    );
    hybridViewerStore.remoteRender();
  },
});
const cell_attribute_range = computed<AttributeRange>({
  get: () => dataStyleStore.meshCellsRemoteCellAttributeRange(dataId),
  set: async (newValue) => {
    const [minimum, maximum] = newValue;
    if (minimum === undefined || maximum === undefined) {
      return;
    }
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      dataStyleStore.setMeshCellsRemoteCellAttributeRange(meshId, minimum, maximum),
    );
    hybridViewerStore.remoteRender();
  },
});
const cell_attribute_color_map = computed<AttributeColorMap | undefined, AttributeColorMap>({
  get: () => dataStyleStore.meshCellsRemoteCellAttributeColorMap(dataId),
  set: async (newValue) => {
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      Promise.resolve(dataStyleStore.setMeshCellsRemoteCellAttributeColorMap(meshId, newValue)),
    );
    hybridViewerStore.remoteRender();
  },
});
const cell_attribute_no_data_color = computed<ColorRGBA>({
  get: () => dataStyleStore.meshCellsRemoteCellAttributeNoDataColor(dataId),
  set: async (newValue) => {
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      dataStyleStore.setMeshCellsRemoteCellAttributeNoDataColor(meshId, newValue),
    );
    hybridViewerStore.remoteRender();
  },
});

async function setVertexAttributeRangesPerData(ranges: RangesPerData): Promise<void> {
  await applyRangesPerData(ranges, (meshId, minimum, maximum) =>
    dataStyleStore.setMeshCellsRemoteVertexAttributeRange(meshId, minimum, maximum),
  );
  hybridViewerStore.remoteRender();
}

async function setCellAttributeRangesPerData(ranges: RangesPerData): Promise<void> {
  await applyRangesPerData(ranges, (meshId, minimum, maximum) =>
    dataStyleStore.setMeshCellsRemoteCellAttributeRange(meshId, minimum, maximum),
  );
  hybridViewerStore.remoteRender();
}
</script>

<template>
  <ViewerOptionsColoringTypeSelector
    feature="dataStyle.coloring"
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
    v-model:cell_attribute_name="cell_attribute_name"
    v-model:cell_attribute_item="cell_attribute_item"
    v-model:cell_attribute_range="cell_attribute_range"
    @cell_attribute_ranges_per_data="setCellAttributeRangesPerData"
    v-model:cell_attribute_color_map="cell_attribute_color_map"
    v-model:cell_attribute_no_data_color="cell_attribute_no_data_color"
    v-model:cell_attribute_time_step="cell_attribute_time_step"
  />
</template>
