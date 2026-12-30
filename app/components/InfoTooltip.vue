<script setup lang="ts">
import type { FeatureGroup, FeatureId } from "@ogw_front/types/features";
import FeatureMark from "@ogw_front/components/Feature/Mark.vue";
import type { Tooltip } from "@ogw_front/types/ui";

// To put in what the user cannot click (a status, a date, a truncated name), or in a button that only opens a menu
// Of choices. A button that does something, or always opens the same panel, takes a FeatureTooltip
interface Props {
  text: Tooltip;
  // The features the button opens: it carries their dot, and their highlight in a search
  opens?: FeatureGroup;
  // Its part of the group, when other buttons open the rest
  features?: FeatureId[];
  location?: string;
  // Such as while the panel of the button is open
  disabled?: boolean;
}
const {
  text,
  opens = undefined,
  features = undefined,
  location = "left",
  disabled = false,
} = defineProps<Props>();
</script>

<template>
  <FeatureMark v-if="opens" :target="opens" :features="features" :label="text" />
  <v-tooltip
    activator="parent"
    :location="location"
    :text="text"
    :disabled="disabled"
    data-testid="infoTooltip"
  />
</template>
