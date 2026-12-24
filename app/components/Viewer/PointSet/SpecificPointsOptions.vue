<script setup lang="ts">
import type { ColorRGBA, Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import {
  type RangesPerData,
  applyRangesPerData,
  useBatchStyle,
} from "@ogw_front/composables/batch_style";
import type { AttributeColorMap } from "@ogw_front/types/attribute";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { MenuItemIndex } from "@ogw_front/types/ui";
import type { MeshId } from "@ogw_front/types/identifiers";
import { POINTS_SETTINGS } from "@ogw_front/utils/data_style_features";
import PointSetPoints from "@ogw_front/assets/viewer_svgs/point_set_points.svg";
import ViewerContextMenuItem from "@ogw_front/components/Viewer/ContextMenu/ContextMenuItem.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import ViewerOptionsColoringTypeSelector from "@ogw_front/components/Viewer/Options/ColoringTypeSelector.vue";
import ViewerOptionsSizeSlider from "@ogw_front/components/Viewer/Options/Sliders/Size.vue";
import ViewerOptionsVisibilitySwitch from "@ogw_front/components/Viewer/Options/VisibilitySwitch.vue";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

interface Props {
  viewerId: ViewerId;
  dataId: DataId;
  index: MenuItemIndex;
}
const { viewerId, dataId, index } = defineProps<Props>();

const dataStyleStore = useDataStyleStore(viewerId);
const hybridViewerStore = useHybridViewerStore(viewerId);
const { applyBatchStyle } = useBatchStyle(viewerId);

const visibility = computed({
  get: () => dataStyleStore.meshPointsRemoteVisibility(dataId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      dataStyleStore.setMeshPointsRemoteVisibility(meshId, newValue),
    );
    hybridViewerStore.remoteRender();
  },
});
const size = computed({
  get: () => dataStyleStore.meshPointsRemoteSize(dataId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      dataStyleStore.setMeshPointsRemoteSize(meshId, newValue),
    );
    hybridViewerStore.remoteRender();
  },
});
const coloring_style_key = computed({
  get: () => dataStyleStore.meshPointsRemoteActiveColoring(dataId),
  set: async (newValue) => {
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      dataStyleStore.setMeshPointsRemoteActiveColoring(meshId, newValue),
    );
    hybridViewerStore.remoteRender();
  },
});
const color = computed<ColorRGBA | undefined>({
  get: () => dataStyleStore.meshPointsRemoteColor(dataId) as ColorRGBA | undefined,
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      dataStyleStore.setMeshPointsRemoteColor(meshId, newValue),
    );
    hybridViewerStore.remoteRender();
  },
});
const opacity = computed<Opacity | undefined>({
  get: () => dataStyleStore.meshPointsRemoteOpacity(dataId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      dataStyleStore.setMeshPointsRemoteOpacity(meshId, newValue),
    );
    hybridViewerStore.remoteRender();
  },
});
const vertex_attribute_name = computed({
  get: () => dataStyleStore.meshPointsRemoteVertexAttributeName(dataId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      Promise.resolve(dataStyleStore.setMeshPointsRemoteVertexAttributeName(meshId, newValue)),
    );
    hybridViewerStore.remoteRender();
  },
});

const vertex_attribute_time_step = computed({
  get: () => dataStyleStore.meshPointsRemoteVertexAttributeTimeStep(dataId),
  set: async (newValue) => {
    if (newValue === undefined) {
      return;
    }
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      Promise.resolve(dataStyleStore.setMeshPointsRemoteVertexAttributeTimeStep(meshId, newValue)),
    );
    hybridViewerStore.remoteRender();
  },
});
const vertex_attribute_item = computed({
  get: () => dataStyleStore.meshPointsRemoteVertexAttributeItem(dataId),
  set: async (newValue) => {
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      Promise.resolve(dataStyleStore.setMeshPointsRemoteVertexAttributeItem(meshId, newValue)),
    );
    hybridViewerStore.remoteRender();
  },
});
const vertex_attribute_range = computed({
  get: () => dataStyleStore.meshPointsRemoteVertexAttributeRange(dataId),
  set: async (newValue) => {
    const [minimum, maximum] = newValue;
    if (minimum === undefined || maximum === undefined) {
      return;
    }
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      Promise.resolve(
        dataStyleStore.setMeshPointsRemoteVertexAttributeRange(meshId, minimum, maximum),
      ),
    );
    hybridViewerStore.remoteRender();
  },
});
const vertex_attribute_color_map = computed<AttributeColorMap | undefined, AttributeColorMap>({
  get: () => dataStyleStore.meshPointsRemoteVertexAttributeColorMap(dataId),
  set: async (newValue) => {
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      Promise.resolve(dataStyleStore.setMeshPointsRemoteVertexAttributeColorMap(meshId, newValue)),
    );
    hybridViewerStore.remoteRender();
  },
});
const vertex_attribute_no_data_color = computed<ColorRGBA>({
  get: () => dataStyleStore.meshPointsRemoteVertexAttributeNoDataColor(dataId),
  set: async (newValue) => {
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      dataStyleStore.setMeshPointsRemoteVertexAttributeNoDataColor(meshId, newValue),
    );
    hybridViewerStore.remoteRender();
  },
});

async function setVertexAttributeRangesPerData(ranges: RangesPerData): Promise<void> {
  await applyRangesPerData(ranges, (meshId, minimum, maximum) =>
    dataStyleStore.setMeshPointsRemoteVertexAttributeRange(meshId, minimum, maximum),
  );
  hybridViewerStore.remoteRender();
}
</script>
<template>
  <ViewerContextMenuItem
    data-testid="meshPointsMenu"
    :viewer-id="viewerId"
    :index="index"
    :btnImage="PointSetPoints"
    tooltip="Points options"
    :settings="POINTS_SETTINGS"
  >
    <template #options>
      <ViewerOptionsVisibilitySwitch
        feature="dataStyle.visibility.points"
        data-testid="meshPointsVisibilitySwitch"
        v-model="visibility"
      />
      <template v-if="visibility">
        <v-divider class="my-2" />
        <ViewerOptionsSizeSlider data-testid="meshPointsSizeSlider" v-model="size" />
        <ViewerOptionsColoringTypeSelector
          :data-id="dataId"
          v-model:coloring_style_key="coloring_style_key"
          v-model:color="color"
          v-model:opacity="opacity"
          v-model:vertex_attribute_name="vertex_attribute_name"
          v-model:vertex_attribute_item="vertex_attribute_item"
          v-model:vertex_attribute_range="vertex_attribute_range"
          @vertex_attribute_ranges_per_data="setVertexAttributeRangesPerData"
          v-model:vertex_attribute_color_map="vertex_attribute_color_map"
          v-model:vertex_attribute_no_data_color="vertex_attribute_no_data_color"
          v-model:vertex_attribute_time_step="vertex_attribute_time_step"
        />
      </template>
    </template>
  </ViewerContextMenuItem>
</template>
