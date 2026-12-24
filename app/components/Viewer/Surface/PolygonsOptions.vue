<script setup lang="ts">
import type { MenuItemIndex, Tooltip } from "@ogw_front/types/ui";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { FILL_SETTINGS } from "@ogw_front/utils/data_style_features";
import type { MeshId } from "@ogw_front/types/identifiers";
import PolygonalSurfacePolygons from "@ogw_front/assets/viewer_svgs/surface_triangles.svg";
import ViewerContextMenuItem from "@ogw_front/components/Viewer/ContextMenu/ContextMenuItem.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import ViewerOptionsVisibilitySwitch from "@ogw_front/components/Viewer/Options/VisibilitySwitch.vue";
import ViewerSurfacePolygonsColoring from "@ogw_front/components/Viewer/Surface/PolygonsColoring.vue";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useBatchStyle } from "@ogw_front/composables/batch_style";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

interface Props {
  viewerId: ViewerId;
  dataId: DataId;
  index: MenuItemIndex;
  tooltip?: Tooltip;
}
const { viewerId, dataId, index, tooltip = "Polygons options" } = defineProps<Props>();

const dataStyleStore = useDataStyleStore(viewerId);
const hybridViewerStore = useHybridViewerStore(viewerId);
const { applyBatchStyle } = useBatchStyle(viewerId);

const visibility = computed<Visibility>({
  get: () => dataStyleStore.meshPolygonsRemoteVisibility(dataId),
  set: async (newValue) => {
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      dataStyleStore.setMeshPolygonsRemoteVisibility(meshId, newValue),
    );
    hybridViewerStore.remoteRender();
  },
});
</script>

<template>
  <ViewerContextMenuItem
    data-testid="meshPolygonsMenu"
    :viewer-id="viewerId"
    :index="index"
    :tooltip="tooltip"
    :settings="FILL_SETTINGS"
    :btnImage="PolygonalSurfacePolygons"
  >
    <template #options>
      <ViewerOptionsVisibilitySwitch
        data-testid="meshPolygonsVisibilitySwitch"
        v-model="visibility"
      />
      <template v-if="visibility">
        <ViewerSurfacePolygonsColoring :viewer-id="viewerId" :data-id="dataId" />
      </template>
    </template>
  </ViewerContextMenuItem>
</template>
