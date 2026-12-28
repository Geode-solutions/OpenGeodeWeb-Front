<script setup lang="ts">
import { type FeedbackId, useFeedbackStore } from "@ogw_front/stores/feedback";
import type { VSnackbar } from "vuetify/components";
import { useResizeObserver } from "@vueuse/core";

type Feedback = (typeof feedbackStore.feedbacks)[number];

// The position of a snackbar in the stack of displayed feedbacks
type SnackbarIndex = number;

const GAP_BETWEEN_SNACKERS = 8;
const FIRST_SNACKER_MARGIN = 8;
// The minimum height of a Vuetify snackbar, until its real one is measured
const SINGLE_LINE_SNACKER_HEIGHT = 48;

const ERROR_SIZE = {
  // Vuetify's own minimum width overflows a narrow window
  minWidth: "min(344px, calc(100vw - 16px))",
  maxWidth: "min(400px, calc(100vw - 16px))",
};
// Vuetify's own minimum width applies: it is larger
const MESSAGE_SIZE = { maxWidth: "200px" };

const feedbackStore = useFeedbackStore();
const snackbars = ref<VSnackbar[]>([]);
const heights = ref(new Map<FeedbackId, number>());

// The visible boxes, teleported to the overlay container of Vuetify
const boxes = computed(() =>
  snackbars.value
    .map((snackbar) => snackbar.contentEl)
    .filter((element) => element instanceof HTMLElement),
);

useResizeObserver(boxes, () => {
  heights.value = new Map(
    boxes.value.map((box) => [box.dataset.feedbackId ?? "", box.offsetHeight]),
  );
});

function snackbarHeight({ id }: Feedback): number {
  const height = heights.value.get(id) ?? 0;
  return height > 0 ? height : SINGLE_LINE_SNACKER_HEIGHT;
}

// The newest snackbar is at the bottom, always on screen: the older ones move up
function calc_margin(index: SnackbarIndex): string {
  let margin = FIRST_SNACKER_MARGIN;
  for (const feedback of feedbackStore.feedbacks.slice(index + 1)) {
    margin += snackbarHeight(feedback) + GAP_BETWEEN_SNACKERS;
  }
  return `${margin}px`;
}

function runAction(feedback: Feedback): void {
  try {
    feedback.action?.onClick();
  } finally {
    // The snackbar closes even when the action fails
    feedbackStore.delete_feedback(feedback.id);
  }
}
</script>

<template>
  <!-- Out of the global stack of Vuetify, whose top overlay is the only one to receive Escape: an open error
    would keep it from the dialog or menu below. VSnackbar passes this attribute on to its VOverlay -->
  <v-snackbar
    v-for="(feedback, index) in feedbackStore.feedbacks"
    ref="snackbars"
    :key="feedback.id"
    :model-value="true"
    data-testid="feedbackSnackbar"
    :style="{ 'margin-bottom': calc_margin(index) }"
    :color="feedback.type"
    location="bottom right"
    transition="slide-x-reverse-transition"
    v-bind="feedback.type === 'error' ? ERROR_SIZE : MESSAGE_SIZE"
    :content-props="{ 'data-feedback-id': feedback.id }"
    timeout="-1"
    z-index="4"
    _disable-global-stack
    @update:model-value="feedbackStore.delete_feedback(feedback.id)"
  >
    <v-row
      density="compact"
      class="flex-nowrap"
      :class="{ 'message-row': feedback.type !== 'error' }"
    >
      <v-col cols="auto">
        <v-tooltip v-if="feedback.type === 'error'" location="left">
          <span>
            error: {{ feedback.code }} {{ feedback.name }}<br />
            ressource: {{ feedback.route }}
            <br />
          </span>
          <template #activator="{ props }">
            <v-icon v-bind="props" class="justify-right"> ph-info </v-icon>
          </template>
        </v-tooltip>
        <v-tooltip v-else-if="feedback.type === 'success'" location="left">
          <v-icon class="justify-right"> ph-check-circle </v-icon>
        </v-tooltip>
        <v-tooltip v-else-if="feedback.type === 'warning'" location="left">
          <v-icon class="justify-right"> ph-warning </v-icon>
        </v-tooltip>
        <!-- The same error came again: without a count, a failed retry would show nothing -->
        <div
          v-if="(feedback.occurrences ?? 1) > 1"
          data-testid="feedbackOccurrences"
          class="text-caption text-center"
        >
          ×{{ feedback.occurrences }}
        </div>
      </v-col>
      <!-- A touch scroll of the description is not a swipe that closes the snackbar -->
      <v-col cols="9" data-testid="feedbackDescription" class="description" @touchend.stop>
        <v-tooltip location="top">
          <span>
            {{ feedback.description }}
            <br />
          </span>
          <template #activator="{ props }">
            <div v-bind="props">
              {{ feedback.description }}
            </div>
          </template>
        </v-tooltip>
      </v-col>
      <v-spacer />
      <v-col v-if="feedback.action" cols="auto">
        <v-tooltip location="top" :text="feedback.action.label">
          <template #activator="{ props }">
            <v-btn
              v-bind="props"
              icon
              variant="flat"
              size="20"
              :color="feedback.type"
              data-testid="feedbackActionBtn"
              @click.stop="runAction(feedback)"
            >
              <v-icon icon="ph-pencil-simple" size="20" />
            </v-btn>
          </template>
        </v-tooltip>
      </v-col>
      <v-col cols="auto">
        <v-btn
          icon
          aria-label="Close"
          data-testid="feedbackCloseBtn"
          variant="flat"
          size="20"
          :color="feedback.type"
          @click.stop="feedbackStore.delete_feedback(feedback.id)"
        >
          <v-icon icon="ph-x" size="20" />
        </v-btn>
      </v-col>
    </v-row>
  </v-snackbar>
</template>

<style scoped>
.v-snackbar :deep(.v-snackbar__content) {
  width: 100%;
}
/* The buttons are a little higher than a line of text: without this, a message of one line would be
   higher than the 48px of a Vuetify snackbar */
.message-row > :not(.description) {
  max-height: 20px;
}
.description {
  max-height: 120px;
  overflow-y: auto;
  overflow-wrap: anywhere;
  white-space: pre-line;
}
</style>
