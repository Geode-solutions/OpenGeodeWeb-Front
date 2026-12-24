<script setup lang="ts">
import BasicSwitch from "@ogw_front/components/Basic/Switch.vue";
import type { DataStyleFeatureId } from "@ogw_front/utils/data_style_features";
import SettingRow from "@ogw_front/components/Viewer/Options/SettingRow.vue";

interface Props {
  // What it hides: an object unless given
  feature?: DataStyleFeatureId;
}
const { feature = "dataStyle.visibility" } = defineProps<Props>();
const visibility = defineModel<boolean>();
</script>

<template>
  <SettingRow :feature="feature">
    <BasicSwitch v-model="visibility" />
  </SettingRow>
</template>
