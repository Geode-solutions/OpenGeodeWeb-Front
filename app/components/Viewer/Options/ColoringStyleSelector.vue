<script setup lang="ts">
import type { ColoringStyle } from "@ogw_front/utils/coloring_styles";
import type { FeatureId } from "@ogw_front/types/features";
import FeatureTooltip from "@ogw_front/components/FeatureTooltip.vue";
import type { Label } from "@ogw_front/types/ui";
import SettingRow from "@ogw_front/components/Viewer/Options/SettingRow.vue";

// The list of the coloring styles, each with its own card
interface Props {
  styles: ColoringStyle[];
  // Named after what it colors
  feature: FeatureId;
}
const { styles, feature } = defineProps<Props>();
const selectedLabel = defineModel<Label>();
</script>

<template>
  <SettingRow :feature="feature" icon="ph-paint-bucket" opens="dataStyle.coloring">
    <v-select
      data-testid="coloringStyleSelector"
      v-model="selectedLabel"
      :items="styles"
      item-title="name"
      item-value="name"
      label="Select coloring style"
      density="compact"
      hide-details
    >
      <template #item="{ props: itemProps, item: style }">
        <v-list-item v-bind="itemProps" role="option" :aria-label="style.name">
          <FeatureTooltip :feature="style.feature" :icon="style.icon" />
        </v-list-item>
      </template>
    </v-select>
  </SettingRow>
</template>
