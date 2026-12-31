<script setup lang="ts">
import BasicSlider from "@ogw_front/components/Basic/Slider.vue";
import SettingRow from "@ogw_front/components/Viewer/Options/SettingRow.vue";

const width = defineModel<number>();
</script>

<template>
  <SettingRow feature="dataStyle.width" icon="ph-ruler">
    <BasicSlider v-model="width" />
  </SettingRow>
</template>
