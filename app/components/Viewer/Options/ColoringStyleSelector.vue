<script setup lang="ts">
import {
  COLORING_FEATURE,
  type ColoringScope,
  coloringFeatureId,
} from "@ogw_front/utils/data_style_features";
import type { ColoringStyleOptions } from "@ogw_front/utils/coloring_styles";
import type { FeatureId } from "@ogw_front/types/features";
import FeatureTooltip from "@ogw_front/components/FeatureTooltip.vue";
import type { Label } from "@ogw_front/types/ui";
import SettingRow from "@ogw_front/components/Viewer/Options/SettingRow.vue";

// The list of the coloring styles, each with its own card
interface Props {
  styles: ColoringStyleOptions;
  // On a model: all the components of a type, or a single one
  scope?: ColoringScope;
}
const { styles, scope = undefined } = defineProps<Props>();
const selectedLabel = defineModel<Label>();

const feature = computed(() =>
  scope === undefined ? COLORING_FEATURE : (`${COLORING_FEATURE}.${scope}` as const),
);

function styleFeature(index: number): FeatureId {
  return coloringFeatureId(styles.values[index] ?? "");
}
</script>

<template>
  <SettingRow :feature="feature" :opens="COLORING_FEATURE">
    <v-select
      data-testid="coloringStyleSelector"
      v-model="selectedLabel"
      :items="styles.labels"
      label="Select coloring style"
      density="compact"
      hide-details
    >
      <template #item="{ props: itemProps, item: label, index }">
        <v-list-item v-bind="itemProps" role="option" :aria-label="label">
          <FeatureTooltip :feature="styleFeature(index)" />
        </v-list-item>
      </template>
    </v-select>
  </SettingRow>
</template>
