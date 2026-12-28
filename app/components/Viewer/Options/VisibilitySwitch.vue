<script setup lang="ts">
import BasicSwitch from "@ogw_front/components/Basic/Switch.vue";
import type { FeatureId } from "@ogw_front/types/features";
import SettingRow from "@ogw_front/components/Viewer/Options/SettingRow.vue";

interface Props {
  // Named after what it hides
  feature: FeatureId;
}
const { feature } = defineProps<Props>();
const visibility = defineModel<boolean>();
</script>

<template>
  <SettingRow :feature="feature" icon="ph-fill ph-eye">
    <BasicSwitch v-model="visibility" />
  </SettingRow>
</template>
