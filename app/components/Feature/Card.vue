<script setup lang="ts">
import FeatureVideo from "@ogw_front/components/Feature/Video.vue";
import type { Url } from "@ogw_front/types/files";
import { useFeatureTexts } from "@ogw_front/composables/feature_texts";
import { useFeaturesStore } from "@ogw_front/stores/features";
import { useTheme } from "vuetify";

// The video at its own size (960 px), with the margins of the card
const CARD_WIDTH = 976;

const featuresStore = useFeaturesStore();
const { featureText } = useFeatureTexts();
const theme = useTheme();
const unreadable = ref<Url>();

// Kept while the card fades out
const feature = shallowRef(featuresStore.getFeature(featuresStore.opened));
watch(
  () => featuresStore.getFeature(featuresStore.opened),
  (opened) => {
    feature.value = opened ?? feature.value;
  },
);

const show = computed({
  get: () => featuresStore.opened !== undefined,
  set: (value) => {
    if (!value) {
      featuresStore.close();
    }
  },
});
const text = computed(() => feature.value && featureText(feature.value));
// None for a feature without video, or when its video cannot be read
const source = computed(() => {
  const url = feature.value?.video?.[theme.global.current.value.dark ? "dark" : "light"];
  return url === unreadable.value ? undefined : url;
});
</script>

<template>
  <v-dialog v-model="show" :max-width="CARD_WIDTH" :aria-label="text?.name">
    <v-card v-if="feature && text" rounded="lg" color="surface" data-testid="featureCard">
      <div class="d-flex align-center ga-2 pl-4 pr-2 py-2">
        <h2 class="text-h6 font-weight-bold flex-grow-1 ma-0">{{ text.name }}</h2>
        <v-chip
          v-if="featuresStore.isNew(feature)"
          color="accent"
          variant="flat"
          size="small"
          label
        >
          {{ $t("featureCard.new") }}
        </v-chip>
        <v-btn
          icon="ph-x"
          variant="text"
          size="small"
          :aria-label="$t('featureCard.close')"
          data-testid="featureCardClose"
          @click="featuresStore.close()"
        />
      </div>
      <FeatureVideo v-if="source" :source="source" @error="unreadable = source" />
      <p class="ma-0 px-4 pt-3 pb-4">{{ text.description }}</p>
    </v-card>
  </v-dialog>
</template>
