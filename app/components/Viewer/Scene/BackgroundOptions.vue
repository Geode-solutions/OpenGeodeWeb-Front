<script setup lang="ts">
import { BACKGROUND_SETTINGS } from "@ogw_front/utils/viewer_features";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { MenuItemIndex } from "@ogw_front/types/ui";
import SettingRow from "@ogw_front/components/Viewer/Options/SettingRow.vue";
import ViewerContextMenuItem from "@ogw_front/components/Viewer/ContextMenu/ContextMenuItem.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import ViewerOptionsColorPicker from "@ogw_front/components/Viewer/Options/ColorPicker.vue";
import { useDataStyleStore } from "@ogw_front/stores/data_style";

interface Props {
  viewerId: ViewerId;
  index: MenuItemIndex;
}
const { viewerId, index } = defineProps<Props>();

const dataStyleStore = useDataStyleStore(viewerId);

const backgroundColor = computed<ColorRGBA>({
  get: () => dataStyleStore.sceneStyle.background_color,
  set: async (color) => {
    await dataStyleStore.setSceneRemoteBackgroundColor(color);
  },
});
</script>

<template>
  <ViewerContextMenuItem
    data-testid="sceneBackgroundMenu"
    :viewer-id="viewerId"
    :index="index"
    tooltip="Background"
    :settings="BACKGROUND_SETTINGS"
    btnIcon="ph-image"
  >
    <template #options>
      <SettingRow feature="scene.background">
        <ViewerOptionsColorPicker v-model="backgroundColor" disabled-alpha />
      </SettingRow>
    </template>
  </ViewerContextMenuItem>
</template>
