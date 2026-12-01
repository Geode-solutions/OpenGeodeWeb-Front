<script setup lang="ts">
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { MenuItemIndex } from "@ogw_front/types/ui";
import ViewerContextMenuItem from "@ogw_front/components/Viewer/ContextMenu/ContextMenuItem.vue";
import ViewerOptionsColorPicker from "@ogw_front/components/Viewer/Options/ColorPicker.vue";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useSceneId } from "@ogw_front/composables/scene_id";

interface Props {
  index: MenuItemIndex;
}
const { index } = defineProps<Props>();

const sceneId = useSceneId();
const dataStyleStore = useDataStyleStore(sceneId);

const backgroundColor = computed<ColorRGBA>({
  get: () => dataStyleStore.sceneStyle.background_color,
  set: async (color) => {
    await dataStyleStore.setSceneBackgroundColor(color);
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
