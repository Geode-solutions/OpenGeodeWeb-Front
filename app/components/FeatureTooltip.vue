<script setup lang="ts">
import type { FeatureId, FeatureTarget } from "@ogw_front/types/features";
import type { IconName, Tooltip } from "@ogw_front/types/ui";
import { useEventListener, useTimeoutFn } from "@vueuse/core";
import FeatureCard from "@ogw_front/components/Feature/Card.vue";
import FeatureMark from "@ogw_front/components/Feature/Mark.vue";
import { useFeatureTexts } from "@ogw_front/composables/feature_texts";
import { useFeaturesStore } from "@ogw_front/stores/features";

// To put in a button that does something, or always opens the same panel: the name of its feature, the dot
// Of a new one, and its card after a longer stop
interface Props {
  // Written in full, for the build to list the feature: see modules/features
  feature: FeatureId;
  // Of the feature in a search: the one of its button
  icon?: IconName;
  // One button on each row of a list
  repeated?: boolean;
  // The features the button leads to, when they are not named after its own
  opens?: FeatureTarget;
  // What it is about now, such as the CRS of the project
  detail?: Tooltip;
  location?: string;
}
const {
  feature,
  icon = undefined,
  opens = undefined,
  detail = undefined,
  location = "left",
} = defineProps<Props>();

const CARD_DELAY_MS = 1500;
// Before the feature counts as viewed: the mouse that only passes over the button does not clear its dot
const VIEWED_DELAY_MS = 500;

const featuresStore = useFeaturesStore();
const { featureText } = useFeatureTexts();
const mark = useTemplateRef<InstanceType<typeof FeatureMark>>("mark");
const button = computed(() => mark.value?.button);
const hovered = ref(false);
const cardShown = ref(false);
// Pressed or clicked: neither the tooltip nor the card comes in the way until the mouse or the focus is back
const used = ref(false);
// Under a mouse that has not moved: the button came there by itself, when a panel changed its size
const slidUnder = ref(false);

// Under a mouse that goes to the card of another button
const crossed = computed(
  () => featuresStore.approached !== undefined && featuresStore.approached !== feature,
);
const quiet = computed(() => slidUnder.value || crossed.value);

const registered = computed(() => featuresStore.getFeature(feature));
const text = computed(() => featureText(registered.value ?? { id: feature }));
// The card takes the place of the tooltip
const shown = computed({
  get: () => hovered.value && !quiet.value && !cardShown.value,
  set: (value) => {
    hovered.value = value;
  },
});
// One tooltip or card at a time: the next one does not wait for this one to close
watch(
  () => featuresStore.pointed,
  (pointed) => {
    if (pointed !== feature) {
      hovered.value = false;
      cardShown.value = false;
    }
  },
);

const viewedTimer = useTimeoutFn(
  () => {
    featuresStore.markViewed(feature);
  },
  VIEWED_DELAY_MS,
  { immediate: false },
);
watch(shown, (isShown) => {
  if (isShown) {
    featuresStore.pointed = feature;
    viewedTimer.start();
  } else {
    viewedTimer.stop();
  }
});

useEventListener(button, ["pointerdown", "click"], () => {
  used.value = true;
  hovered.value = false;
});
useEventListener(button, "click", () => {
  featuresStore.markViewed(feature);
});
useEventListener(button, "mouseenter", () => {
  slidUnder.value = true;
});
useEventListener(button, "mousemove", () => {
  slidUnder.value = false;
});
useEventListener(button, "mouseleave", () => {
  used.value = false;
  slidUnder.value = false;
  // Hidden behind the card, the tooltip would come back once the card is closed
  hovered.value = false;
});
useEventListener(button, "blur", () => {
  // A click that moves the focus to a panel leaves the mouse on the button
  used.value = button.value?.matches(":hover") === true && used.value;
});
</script>

<template>
  <FeatureMark ref="mark" :target="feature" :opens="opens" :label="text.name" />
  <v-tooltip
    v-model="shown"
    activator="parent"
    :location="location"
    :open-delay="0"
    :content-class="$style.tooltip"
  >
    <div data-testid="featureTooltip">
      {{ text.name }}
      <div v-if="detail" class="text-caption">{{ detail }}</div>
      <span
        v-if="registered"
        :class="$style.delay"
        :style="{ animationDuration: `${CARD_DELAY_MS}ms` }"
      />
    </div>
  </v-tooltip>
  <FeatureCard
    v-model="cardShown"
    :feature="feature"
    :location="location"
    :open-delay="CARD_DELAY_MS"
    :disabled="used || quiet"
  />
</template>

<style module>
.tooltip {
  overflow: hidden;
}
/* Fills up until the card opens */
.delay {
  position: absolute;
  left: 0;
  bottom: 0;
  width: 0;
  height: 3px;
  background: rgb(var(--v-theme-accent));
  animation: fill linear forwards;
}
@keyframes fill {
  to {
    width: 100%;
  }
}
@media (prefers-reduced-motion: reduce) {
  .delay {
    width: 100%;
    animation: none;
  }
}
</style>
