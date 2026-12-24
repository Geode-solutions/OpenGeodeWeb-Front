<script setup lang="ts">
import { type DataStyleFeatureId, SETTING_ICONS } from "@ogw_front/utils/data_style_features";
import { SCENE_ICONS, type SceneFeatureId } from "@ogw_front/utils/viewer_features";
import type { FeatureTarget } from "@ogw_front/types/features";
import FeatureTooltip from "@ogw_front/components/FeatureTooltip.vue";

const ICONS = { ...SETTING_ICONS, ...SCENE_ICONS };

// A setting of the context menu: its icon and its control, which show the same tooltip and the same card
interface Props {
  feature: DataStyleFeatureId | SceneFeatureId;
  // What its control leads to
  opens?: FeatureTarget;
}
const { feature, opens = undefined } = defineProps<Props>();
</script>

<template>
  <v-row align="center" no-gutters class="setting-row position-relative rounded px-2">
    <v-col cols="auto" class="mr-2">
      <v-icon size="18" :icon="ICONS[feature]" />
    </v-col>
    <v-col>
      <slot />
    </v-col>
    <FeatureTooltip :feature="feature" :opens="opens" />
  </v-row>
</template>

<style scoped>
/* On the icon: the other end of the row is part of the control */
.setting-row {
  --feature-dot-inset: 0 auto auto 20px;
}
</style>
