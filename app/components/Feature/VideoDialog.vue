<script setup lang="ts">
import { FEATURE_VIDEO_HEIGHT, FEATURE_VIDEO_WIDTH } from "@ogw_shared/feature_video";
import FeatureVideo from "@ogw_front/components/Feature/Video.vue";
import { useFeatureTexts } from "@ogw_front/composables/feature_texts";
import { useFeatureVideo } from "@ogw_front/composables/feature_video";
import { useFeaturesStore } from "@ogw_front/stores/features";

// To put once in an app that registers features: the demo of one of them, at the size it was recorded
const HEADER_HEIGHT = 56;
// Smaller in a small window, for the whole video to be visible
const RATIO = FEATURE_VIDEO_WIDTH / FEATURE_VIDEO_HEIGHT;
const WIDTH = `min(${FEATURE_VIDEO_WIDTH}px, 90vw, (90vh - ${HEADER_HEIGHT}px) * ${RATIO})`;

const featuresStore = useFeaturesStore();
const { featureText } = useFeatureTexts();
const featureVideo = useFeatureVideo();

const shown = computed({
  get: () => featuresStore.enlargedVideo !== undefined,
  set: (value) => {
    if (!value) {
      featuresStore.enlargedVideo = undefined;
    }
  },
});
const feature = computed(() => featuresStore.getFeature(featuresStore.enlargedVideo?.feature));
const name = computed(() => (feature.value === undefined ? "" : featureText(feature.value).name));
const source = computed(() => featureVideo(feature.value));
</script>

<template>
  <v-dialog
    v-model="shown"
    :width="WIDTH"
    max-width="none"
    :content-props="{
      'data-testid': 'featureVideoDialog',
      'data-feature-card': featuresStore.enlargedVideo?.feature,
    }"
  >
    <v-card
      v-if="featuresStore.enlargedVideo && source"
      rounded="lg"
      color="surface"
      :aria-label="name"
    >
      <div class="d-flex align-center pl-4 pr-2" :style="{ height: `${HEADER_HEIGHT}px` }">
        <h2 class="text-title-medium font-weight-bold flex-grow-1 ma-0">{{ name }}</h2>
        <v-btn
          icon="ph-x"
          variant="text"
          size="small"
          :aria-label="$t('featureCard.close')"
          data-testid="featureVideoClose"
          @click="shown = false"
        />
      </div>
      <FeatureVideo
        :source="source"
        :start="featuresStore.enlargedVideo.start"
        @error="shown = false"
      />
    </v-card>
  </v-dialog>
</template>
