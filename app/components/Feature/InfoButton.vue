<script setup lang="ts">
import FeatureCard from "@ogw_front/components/Feature/Card.vue";
import type { FeatureId } from "@ogw_front/types/features";
import type { IconName } from "@ogw_front/types/ui";
import { useFeatureTexts } from "@ogw_front/composables/feature_texts";
import { useFeaturesStore } from "@ogw_front/stores/features";

// Shows the card of a feature where its own button does not: in the panel it opened, or in the results of a search
interface Props {
  feature: FeatureId;
  // Of the feature in a search, when it has no other button
  icon?: IconName;
  location?: string;
  // In a list of features, such as the results of a search: this one is not opened
  listed?: boolean;
}
const { feature, icon = undefined, location = "bottom", listed = false } = defineProps<Props>();

// Shorter than on the button of a feature: this one has no other use
const OPEN_DELAY_MS = 200;

const featuresStore = useFeaturesStore();
const { featureText } = useFeatureTexts();
const registered = computed(() => featuresStore.getFeature(feature));
const shown = ref(false);

// The user is in the panel of the feature: it is not new anymore
watch(
  () => feature,
  (opened) => {
    if (!listed) {
      featuresStore.markViewed(opened);
    }
  },
  { immediate: true },
);
</script>

<template>
  <v-btn
    v-if="registered"
    icon
    variant="text"
    size="small"
    :aria-label="$t('featureCard.about', { name: featureText(registered).name })"
    data-testid="featureInfoButton"
    @click.stop="shown = true"
  >
    <v-icon icon="ph-info" />
    <FeatureCard
      v-model="shown"
      :feature="feature"
      :location="location"
      :open-delay="OPEN_DELAY_MS"
    />
  </v-btn>
</template>
