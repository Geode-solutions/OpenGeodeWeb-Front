<script setup lang="ts">
import type { FeatureId, FeatureTarget } from "@ogw_front/types/features";
import FeatureTooltip from "@ogw_front/components/FeatureTooltip.vue";
import type { IconName } from "@ogw_front/types/ui";

// A setting of the context menu: its icon and its control, which show the same tooltip and the same card
interface Props {
  feature: FeatureId;
  icon: IconName;
  // What its control leads to
  opens?: FeatureTarget;
}
const { feature, icon, opens = undefined } = defineProps<Props>();
</script>

<template>
  <v-row align="center" no-gutters class="setting-row position-relative rounded px-2">
    <v-col cols="auto" class="mr-2">
      <v-icon size="18" :icon="icon" />
    </v-col>
    <v-col>
      <slot />
    </v-col>
    <FeatureTooltip :feature="feature" :icon="icon" :opens="opens" />
  </v-row>
</template>

<style scoped>
/* On the icon: the other end of the row is part of the control */
.setting-row {
  --feature-dot-inset: 0 auto auto 20px;
}
</style>
