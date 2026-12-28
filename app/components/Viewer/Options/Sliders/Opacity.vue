<script setup lang="ts">
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import SettingRow from "@ogw_front/components/Viewer/Options/SettingRow.vue";

const opacity = defineModel<Opacity>();
</script>

<template>
  <SettingRow feature="dataStyle.opacity" icon="ph-drop-half">
    <v-slider
      data-testid="opacitySlider"
      v-model="opacity"
      hide-details
      min="0"
      max="1"
      step="0.05"
      density="compact"
    />
  </SettingRow>
</template>
