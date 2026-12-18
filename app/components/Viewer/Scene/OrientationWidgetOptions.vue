<script setup lang="ts">
import type { MenuItemIndex } from "@ogw_front/types/ui";
import ViewerContextMenuItem from "@ogw_front/components/Viewer/ContextMenu/ContextMenuItem.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { ViewerOrientationWidget } from "@ogw_internal/stores/data_style/remote/types";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

interface Props {
  viewerId: ViewerId;
  index: MenuItemIndex;
}
const { viewerId, index } = defineProps<Props>();

const dataStyleStore = useDataStyleStore(viewerId);
const hybridViewerStore = useHybridViewerStore(viewerId);

const orientationWidget = computed<ViewerOrientationWidget>({
  get: () => dataStyleStore.sceneStyle.orientation_widget,
  set: async (marker) => {
    await dataStyleStore.setSceneRemoteOrientationWidget(marker);
    hybridViewerStore.remoteRender();
  },
});
</script>

<template>
  <ViewerContextMenuItem
    data-testid="sceneOrientationWidgetMenu"
    :viewer-id="viewerId"
    :index="index"
    tooltip="Orientation widget"
    btnIcon="ph-compass"
  >
    <template #options>
      <v-btn-toggle
        v-model="orientationWidget"
        data-testid="sceneOrientationWidgetToggle"
        mandatory
        density="compact"
        divided
      >
        <v-btn value="axes" data-testid="sceneOrientationWidgetAxes">Axes</v-btn>
        <v-btn value="compass" data-testid="sceneOrientationWidgetCompass">Compass</v-btn>
      </v-btn-toggle>
    </template>
  </ViewerContextMenuItem>
</template>
