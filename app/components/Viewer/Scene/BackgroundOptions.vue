<script setup lang="ts">
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { MenuItemIndex } from "@ogw_front/types/ui";
import ViewerContextMenuItem from "@ogw_front/components/Viewer/ContextMenu/ContextMenuItem.vue";
import ViewerOptionsColorPicker from "@ogw_front/components/Viewer/Options/ColorPicker.vue";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerId } from "@ogw_front/composables/viewer_id";

interface Props {
  index: MenuItemIndex;
}
const { index } = defineProps<Props>();

const viewerId = useViewerId();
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
    :index="index"
    tooltip="Background"
    btnIcon="ph-image"
  >
    <template #options>
      <ViewerOptionsColorPicker v-model="backgroundColor" disabled-alpha />
    </template>
  </ViewerContextMenuItem>
</template>
