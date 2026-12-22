<script setup lang="ts">
import { useEventListener, useTimeoutFn } from "@vueuse/core";
import type { FeatureId } from "@ogw_front/types/features";
import { useFeatureTexts } from "@ogw_front/composables/feature_texts";
import { useFeaturesStore } from "@ogw_front/stores/features";

// To put in a button: the name and description of its feature, the dot of a new one, and its card after a longer stop
interface Props {
  feature: FeatureId;
  location?: string;
}
const { feature, location = "left" } = defineProps<Props>();

const HINT_WIDTH = 240;
// How long the mouse or the focus stays on the button before the card opens
const CARD_DELAY_MS = 1500;
// Before the feature counts as viewed: the mouse that only passes over the button does not clear its dot
const VIEWED_DELAY_MS = 500;
// The time for the focus or the mouse to come back on the button when the card closes
const RETURN_DELAY_MS = 300;

const featuresStore = useFeaturesStore();
const { featureText } = useFeatureTexts();
const marker = useTemplateRef<HTMLElement>("marker");
const button = shallowRef<HTMLElement>();
const shown = ref(false);
// The card was just closed: it does not open again by itself on the button under the mouse
const cardSeen = ref(false);

const registered = computed(() => featuresStore.getFeature(feature));
const text = computed(() => featureText(registered.value ?? { id: feature }));
const highlighted = computed(() => featuresStore.highlighted === feature);
const opensCard = computed(() => registered.value !== undefined && !cardSeen.value);

const cardTimer = useTimeoutFn(
  () => {
    cardSeen.value = true;
    shown.value = false;
    featuresStore.open(feature);
  },
  CARD_DELAY_MS,
  { immediate: false },
);
const viewedTimer = useTimeoutFn(
  () => {
    featuresStore.markViewed(feature);
  },
  VIEWED_DELAY_MS,
  { immediate: false },
);
const returnTimer = useTimeoutFn(
  () => {
    cardSeen.value = shown.value;
  },
  RETURN_DELAY_MS,
  { immediate: false },
);

watch(shown, (isShown) => {
  cardTimer.stop();
  viewedTimer.stop();
  if (!isShown) {
    // Left without a card: the next stop opens it
    if (featuresStore.opened === undefined) {
      cardSeen.value = false;
    }
    return;
  }
  viewedTimer.start();
  if (opensCard.value) {
    cardTimer.start();
  }
});

watch(
  () => featuresStore.opened,
  (opened) => {
    if (opened === undefined && cardSeen.value) {
      returnTimer.start();
    }
  },
);

watch(highlighted, (isHighlighted) => {
  if (isHighlighted) {
    button.value?.scrollIntoView({ block: "nearest" });
  }
});

// The card opening between the press and the release would take the click
useEventListener(button, "pointerdown", () => {
  cardTimer.stop();
  cardSeen.value = true;
});
// The click uses the feature: neither the hint nor the card stays in the way
useEventListener(button, "click", () => {
  shown.value = false;
  featuresStore.markViewed(feature);
});

onMounted(() => {
  // The content of a v-btn is in an element of its own, marked like this by Vuetify
  button.value =
    marker.value?.parentElement?.closest<HTMLElement>(":not([data-no-activator])") ?? undefined;
  if (button.value) {
    featuresStore.addButton(feature, button.value);
  }
});
onBeforeUnmount(() => {
  if (button.value) {
    featuresStore.removeButton(button.value);
  }
});
</script>

<template>
  <span
    ref="marker"
    :class="[$style.marker, { [$style.highlighted]: highlighted }]"
    :data-feature="feature"
  >
    <span class="d-sr-only">{{ text.name }}</span>
    <span v-if="featuresStore.hasDot(feature)" :class="$style.dot" data-testid="featureDot" />
  </span>
  <v-tooltip
    v-model="shown"
    activator="parent"
    :location="location"
    :open-delay="0"
    :max-width="HINT_WIDTH"
    :content-class="$style.hint"
  >
    <div data-testid="featureHint">
      <strong class="d-block">{{ text.name }}</strong>
      {{ text.description }}
      <span
        v-if="opensCard"
        :class="$style.delay"
        :style="{ animationDuration: `${CARD_DELAY_MS}ms` }"
      />
    </div>
  </v-tooltip>
</template>

<style module>
.marker {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
}
/* Inside the button: the toolbar cuts what goes past it */
.highlighted {
  background: rgba(var(--v-theme-accent), 0.35);
  box-shadow: inset 0 0 0 3px rgb(var(--v-theme-accent));
}
.dot {
  position: absolute;
  top: 2px;
  right: 2px;
  width: 10px;
  height: 10px;
  border: 2px solid rgb(var(--v-theme-surface));
  border-radius: 50%;
  background: rgb(var(--v-theme-accent));
}
.hint {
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
