<script setup lang="ts">
import type { EdgeWidth, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { ImageSource, MenuItemIndex, Tooltip } from "@ogw_front/types/ui";
import type { ColoringCapabilities } from "@ogw_front/types/props/viewer/options";
import { EDGES_SETTINGS } from "@ogw_front/utils/data_style_features";
import type { MeshId } from "@ogw_front/types/identifiers";
import ViewerContextMenuItem from "@ogw_front/components/Viewer/ContextMenu/ContextMenuItem.vue";
import ViewerGenericMeshEdgesColoring from "@ogw_front/components/Viewer/Generic/Mesh/EdgesColoring.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import ViewerOptionsVisibilitySwitch from "@ogw_front/components/Viewer/Options/VisibilitySwitch.vue";
import ViewerOptionsWidthSlider from "@ogw_front/components/Viewer/Options/Sliders/Width.vue";
import { useBatchStyle } from "@ogw_front/composables/batch_style";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

interface Props {
  viewerId: ViewerId;
  dataId: MeshId;
  index: MenuItemIndex;
  btnImage: ImageSource;
  tooltip?: Tooltip;
  capabilities: ColoringCapabilities;
}
const {
  viewerId,
  dataId,
  index,
  btnImage,
  tooltip = "Edges options",
  capabilities,
} = defineProps<Props>();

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
    :tooltip="tooltip"
    :settings="EDGES_SETTINGS"
    :btnImage="btnImage"
  >
    <template #options>
      <v-row>
        <v-col>
          <ViewerOptionsVisibilitySwitch
            feature="dataStyle.visibility.edges"
            data-testid="meshEdgesVisibilitySwitch"
            v-model="visibility"
          />
        </v-col>
      </v-row>
      <template v-if="visibility">
        <v-divider class="my-2" />
        <ViewerOptionsWidthSlider data-testid="meshEdgesWidthSlider" v-model="width" />
        <ViewerGenericMeshEdgesColoring
          :viewer-id="viewerId"
          :data-id="dataId"
          :capabilities="capabilities"
        />
      </template>
    </template>
  </ViewerContextMenuItem>
</template>
