<script setup lang="ts">
import type { MenuItemIndex, Title } from "@ogw_front/types/ui";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import SettingRow from "@ogw_front/components/Viewer/Options/SettingRow.vue";
import { TEXT_SETTINGS } from "@ogw_front/utils/viewer_features";
import ViewerContextMenuItem from "@ogw_front/components/Viewer/ContextMenu/ContextMenuItem.vue";
import type { ViewerFontFamily } from "@ogw_internal/stores/data_style/remote/types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import ViewerOptionsColorPicker from "@ogw_front/components/Viewer/Options/ColorPicker.vue";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

interface Props {
  viewerId: ViewerId;
  index: MenuItemIndex;
}
const { viewerId, index } = defineProps<Props>();

const dataStyleStore = useDataStyleStore(viewerId);
const hybridViewerStore = useHybridViewerStore(viewerId);

const FONT_FAMILIES: { title: Title; value: ViewerFontFamily }[] = [
  { title: "Arial", value: "arial" },
  { title: "Courier", value: "courier" },
  { title: "Times", value: "times" },
];

const textColor = computed<ColorRGBA>({
  get: () => dataStyleStore.sceneStyle.text.color,
  set: async (color) => {
    await dataStyleStore.setSceneRemoteTextColor(color);
    hybridViewerStore.remoteRender();
  },
});

const fontFamily = computed<ViewerFontFamily>({
  get: () => dataStyleStore.sceneStyle.text.font_family,
  set: async (font_family) => {
    await dataStyleStore.setSceneRemoteFontFamily(font_family);
    hybridViewerStore.remoteRender();
  },
});
</script>

<template>
  <ViewerContextMenuItem
    data-testid="sceneTextMenu"
    :viewer-id="viewerId"
    :index="index"
    tooltip="Text"
    :settings="TEXT_SETTINGS"
    btnIcon="ph-text-aa"
  >
    <template #options>
      <SettingRow feature="scene.font">
        <v-select
          v-model="fontFamily"
          data-testid="sceneFontFamilySelect"
          :items="FONT_FAMILIES"
          label="Font"
          density="compact"
          hide-details
        />
      </SettingRow>
      <SettingRow feature="scene.textColor" class="mt-2">
        <ViewerOptionsColorPicker v-model="textColor" />
      </SettingRow>
    </template>
  </ViewerContextMenuItem>
</template>
