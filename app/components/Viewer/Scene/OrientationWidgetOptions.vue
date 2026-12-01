<script setup lang="ts">
import type { MenuItemIndex } from "@ogw_front/types/ui";
import type { SceneOrientationWidget } from "@ogw_internal/stores/data_style/types";
import ViewerContextMenuItem from "@ogw_front/components/Viewer/ContextMenu/ContextMenuItem.vue";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useSceneId } from "@ogw_front/composables/scene_id";

interface Props {
  index: MenuItemIndex;
}
const { index } = defineProps<Props>();

const sceneId = useSceneId();
const dataStyleStore = useDataStyleStore(sceneId);
const hybridViewerStore = useHybridViewerStore(sceneId);

const orientationWidget = computed<SceneOrientationWidget>({
  get: () => dataStyleStore.sceneStyle.orientation_widget,
  set: async (marker) => {
    await dataStyleStore.setSceneOrientationWidget(marker);
    hybridViewerStore.remoteRender();
  },
});
</script>

<template>
  <ViewerContextMenuItem
    data-testid="sceneOrientationWidgetMenu"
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
