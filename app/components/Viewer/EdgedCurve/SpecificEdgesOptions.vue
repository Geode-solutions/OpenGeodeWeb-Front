<script setup lang="ts">
import type { EdgeWidth, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { EDGES_SETTINGS } from "@ogw_front/utils/data_style_features";
import EdgedCurveEdges from "@ogw_front/assets/viewer_svgs/edged_curve_edges.svg";
import type { MenuItemIndex } from "@ogw_front/types/ui";
import type { MeshId } from "@ogw_front/types/identifiers";
import ViewerContextMenuItem from "@ogw_front/components/Viewer/ContextMenu/ContextMenuItem.vue";
import ViewerEdgedCurveSpecificEdgesColoring from "@ogw_front/components/Viewer/EdgedCurve/SpecificEdgesColoring.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import ViewerOptionsVisibilitySwitch from "@ogw_front/components/Viewer/Options/VisibilitySwitch.vue";
import ViewerOptionsWidthSlider from "@ogw_front/components/Viewer/Options/Sliders/Width.vue";
import { useBatchStyle } from "@ogw_front/composables/batch_style";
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

const visibility = computed<Visibility>({
  get: () => dataStyleStore.meshEdgesRemoteVisibility(dataId),
  set: async (newValue) => {
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      dataStyleStore.setMeshEdgesRemoteVisibility(meshId, newValue),
    );
    hybridViewerStore.remoteRender();
  },
});
const width = computed<EdgeWidth>({
  get: () => dataStyleStore.meshEdgesRemoteWidth(dataId),
  set: async (newValue) => {
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      dataStyleStore.setMeshEdgesRemoteWidth(meshId, newValue),
    );
    hybridViewerStore.remoteRender();
  },
});
</script>

<template>
  <ViewerContextMenuItem
    data-testid="meshEdgesMenu"
    :viewer-id="viewerId"
    :index="index"
    :btnImage="EdgedCurveEdges"
    tooltip="Edges options"
    :settings="EDGES_SETTINGS"
  >
    <template #options>
      <ViewerOptionsVisibilitySwitch
        feature="dataStyle.visibility.edges"
        data-testid="meshEdgesVisibilitySwitch"
        v-model="visibility"
      />
      <template v-if="visibility">
        <v-divider class="my-2" />
        <ViewerOptionsWidthSlider data-testid="meshEdgesWidthSlider" v-model="width" />
        <ViewerEdgedCurveSpecificEdgesColoring :viewer-id="viewerId" :data-id="dataId" />
      </template>
    </template>
  </ViewerContextMenuItem>
</template>
