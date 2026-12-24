<script setup lang="ts">
import type { ImageSource, MenuItemIndex, Tooltip } from "@ogw_front/types/ui";
import type { ColoringCapabilities } from "@ogw_front/types/props/viewer/options";
import { FILL_SETTINGS } from "@ogw_front/utils/data_style_features";
import type { MeshId } from "@ogw_front/types/identifiers";
import ViewerContextMenuItem from "@ogw_front/components/Viewer/ContextMenu/ContextMenuItem.vue";
import ViewerGenericMeshPolygonsColoring from "@ogw_front/components/Viewer/Generic/Mesh/PolygonsColoring.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import ViewerOptionsVisibilitySwitch from "@ogw_front/components/Viewer/Options/VisibilitySwitch.vue";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useBatchStyle } from "@ogw_front/composables/batch_style";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

interface Props {
  viewerId: ViewerId;
  dataId: MeshId;
  index: MenuItemIndex;
  btnImage: ImageSource;
  tooltip?: Tooltip;
  capabilities?: ColoringCapabilities;
}
const {
  viewerId,
  dataId,
  index,
  btnImage,
  tooltip = "Polygons options",
  capabilities = {},
} = defineProps<Props>();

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
    :btnImage="btnImage"
  >
    <template #options>
      <ViewerOptionsVisibilitySwitch
        data-testid="meshPolygonsVisibilitySwitch"
        v-model="visibility"
      />
      <template v-if="visibility">
        <v-divider />
        <ViewerGenericMeshPolygonsColoring
          :viewer-id="viewerId"
          :data-id="dataId"
          :capabilities="capabilities"
        />
      </template>
    </template>
  </ViewerContextMenuItem>
</template>
