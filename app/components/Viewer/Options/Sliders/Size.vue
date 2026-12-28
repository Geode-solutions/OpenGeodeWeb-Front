<script setup lang="ts">
import BasicSlider from "@ogw_front/components/Basic/Slider.vue";
import SettingRow from "@ogw_front/components/Viewer/Options/SettingRow.vue";

const size = defineModel<number>();
</script>

<template>
  <SettingRow feature="dataStyle.size" icon="ph-ruler">
    <BasicSlider v-model="size" />
  </SettingRow>
</template>
