<script setup lang="ts">
import type { ImageSource, MenuItemIndex, Tooltip } from "@ogw_front/types/ui";
import { FILL_SETTINGS } from "@ogw_front/utils/data_style_features";
import type { MeshId } from "@ogw_front/types/identifiers";
import ViewerContextMenuItem from "@ogw_front/components/Viewer/ContextMenu/ContextMenuItem.vue";
import ViewerGenericMeshPolyhedraColoring from "@ogw_front/components/Viewer/Generic/Mesh/PolyhedraColoring.vue";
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
  tooltip: Tooltip;
}
const { viewerId, dataId, index, btnImage, tooltip } = defineProps<Props>();

const dataStyleStore = useDataStyleStore(viewerId);
const hybridViewerStore = useHybridViewerStore(viewerId);
const { applyBatchStyle } = useBatchStyle(viewerId);

const visibility = computed<Visibility>({
  get: () => dataStyleStore.meshPolyhedraRemoteVisibility(dataId),
  set: async (newValue) => {
    await applyBatchStyle(dataId, (meshId: MeshId) =>
      dataStyleStore.setMeshPolyhedraRemoteVisibility(meshId, newValue),
    );
    hybridViewerStore.remoteRender();
  },
});
</script>

<template>
  <ViewerContextMenuItem
    data-testid="meshPolyhedraMenu"
    :viewer-id="viewerId"
    :index="index"
    :tooltip="tooltip"
    :settings="FILL_SETTINGS"
    :btnImage="btnImage"
  >
    <template #options>
      <ViewerOptionsVisibilitySwitch
        data-testid="meshPolyhedraVisibilitySwitch"
        v-model="visibility"
      />
      <template v-if="visibility">
        <v-divider />
        <ViewerGenericMeshPolyhedraColoring :viewer-id="viewerId" :data-id="dataId" />
      </template>
    </template>
  </ViewerContextMenuItem>
</template>
