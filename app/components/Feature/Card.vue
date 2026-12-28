<script setup lang="ts">
import type { FeatureId } from "@ogw_front/types/features";
import FeatureVideo from "@ogw_front/components/Feature/Video.vue";
import type { Url } from "@ogw_front/types/files";
import { useEventListener } from "@vueuse/core";
import { useFeatureTexts } from "@ogw_front/composables/feature_texts";
import { useFeatureVideo } from "@ogw_front/composables/feature_video";
import { useFeaturesStore } from "@ogw_front/stores/features";
import { useWayToCard } from "@ogw_front/composables/way_to_card";

// To put in a button: the demo of a feature and how to use it, next to the button. It opens while the mouse or the focus
// Stays on the button, stays open while the mouse is on it, and closes by itself after
interface Props {
  feature: FeatureId;
  location?: string;
  // How long the mouse or the focus stays on the button before the card opens
  openDelay: number;
  disabled?: boolean;
}
const { feature, location = "left", openDelay, disabled = false } = defineProps<Props>();
const model = defineModel<boolean>({ default: false });

const CARD_WIDTH = 340;
// From the button to the card
const GAP = 8;
// Once the mouse is out of the card
const CLOSE_DELAY_MS = 300;

const featuresStore = useFeaturesStore();
const { featureText } = useFeatureTexts();
const featureVideo = useFeatureVideo();
const overlay = useTemplateRef("overlay");
const button = computed(() => overlay.value?.activatorEl);
const content = computed(() => overlay.value?.contentEl);
const unreadable = ref<Url>();
const pressed = ref(false);
const leftWhilePressed = ref(false);

const registered = computed(() => featuresStore.getFeature(feature));
const text = computed(() => featureText(registered.value ?? { id: feature }));
// None for a feature without video, or when its video cannot be read
const source = computed(() => {
  const url = featureVideo(registered.value);
  return url === unreadable.value ? undefined : url;
});

const wayToCard = useWayToCard(() => content.value, {
  onGiveUp: () => {
    model.value = false;
  },
});
// The mouse that moves along the video with its button down may go out of the card: it closes once released
const shown = computed({
  get: () => model.value,
  set: (value) => {
    leftWhilePressed.value = !value && pressed.value;
    model.value = value || pressed.value || wayToCard.isOnTheWay.value;
  },
});
useEventListener(button, "mouseleave", ({ clientX, clientY }: MouseEvent) => {
  if (model.value) {
    wayToCard.leave({ x: clientX, y: clientY });
  }
});
useEventListener(button, "mouseenter", wayToCard.arrive);
useEventListener(content, "mouseenter", wayToCard.arrive);
// The buttons on the way to the card stay quiet
watch(
  wayToCard.isOnTheWay,
  (isOnTheWay) => {
    featuresStore.approached = isOnTheWay ? feature : undefined;
  },
  { flush: "sync" },
);

function release(): void {
  pressed.value = false;
  if (leftWhilePressed.value) {
    shown.value = false;
  }
}

// Released anywhere on the page
function press(): void {
  pressed.value = true;
  globalThis.addEventListener("pointerup", release, { once: true });
}
onBeforeUnmount(() => {
  wayToCard.arrive();
  globalThis.removeEventListener("pointerup", release);
});

function enlarge(start: number): void {
  featuresStore.enlargedVideo = { feature, start };
  model.value = false;
}

watch(model, (isShown) => {
  if (isShown) {
    featuresStore.markViewed(feature);
  } else {
    wayToCard.arrive();
  }
});
</script>

<template>
  <v-overlay
    ref="overlay"
    v-model="shown"
    activator="parent"
    :disabled="disabled || registered === undefined"
    open-on-hover
    open-on-focus
    :open-delay="openDelay"
    :close-delay="CLOSE_DELAY_MS"
    location-strategy="connected"
    scroll-strategy="reposition"
    :location="location"
    :offset="GAP"
    :width="CARD_WIDTH"
    :scrim="false"
    :content-props="{ 'data-testid': 'featureCard', 'data-feature-card': feature }"
  >
    <v-card
      rounded="lg"
      color="surface"
      elevation="8"
      role="dialog"
      tabindex="-1"
      :aria-label="text.name"
      @pointerdown="press"
      @pointerenter="leftWhilePressed = false"
    >
      <div class="d-flex align-center ga-2 px-4 py-2">
        <h2 class="text-title-medium font-weight-bold flex-grow-1 ma-0">{{ text.name }}</h2>
        <v-chip
          v-if="featuresStore.isNew(feature)"
          color="accent"
          variant="flat"
          size="small"
          label
        >
          {{ $t("featureCard.new") }}
        </v-chip>
      </div>
      <FeatureVideo
        v-if="source"
        class="mx-2"
        :source="source"
        enlargeable
        @error="unreadable = source"
        @enlarge="enlarge"
      />
      <p class="text-body-medium ma-0 px-4 pt-3 pb-4">{{ text.description }}</p>
    </v-card>
  </v-overlay>
</template>
