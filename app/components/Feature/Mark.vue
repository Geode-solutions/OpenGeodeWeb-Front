<script setup lang="ts">
import type { FeatureId, FeatureTarget } from "@ogw_front/types/features";
import type { Title } from "@ogw_front/types/ui";
import { isWithin } from "@ogw_front/utils/feature_ids";
import { useFeaturesStore } from "@ogw_front/stores/features";

// To put in a button, over its content: the dot of what is new, and the highlight of a search
interface Props {
  target: FeatureTarget;
  // What the button leads to besides, such as the styles of a list
  opens?: FeatureTarget;
  // Only these ones, for a button that opens a part of a group
  features?: FeatureId[];
  // Read by the screen readers, for a button with only an icon
  label?: Title;
}
const { target, opens = undefined, features = undefined, label = undefined } = defineProps<Props>();

const featuresStore = useFeaturesStore();
const marker = useTemplateRef<HTMLElement>("marker");
const button = shallowRef<HTMLElement>();

// A feature without a button on the page is behind the closest one that leads to it
const highlighted = computed(() => {
  const id = featuresStore.highlighted;
  if (id === undefined) {
    return false;
  }
  const closest = featuresStore.closestTarget(id);
  return (
    closest !== undefined &&
    (closest === target || closest === opens) &&
    (features === undefined || features.some((item) => isWithin(id, item)))
  );
});
// A setting listed with its parts is only there through them: "dataStyle.coloring" with "dataStyle.coloring.type"
const ownFeatures = computed(() =>
  features?.filter((item) => !features.some((part) => part !== item && isWithin(part, item))),
);
const hasDot = computed(() =>
  (ownFeatures.value ?? [target]).some((item) => featuresStore.hasDot(item)),
);

watch(highlighted, (isHighlighted) => {
  if (isHighlighted) {
    button.value?.scrollIntoView({ block: "nearest" });
  }
});

// The same mark may go to another feature, in a list that changes its order
watch(
  () => ({ element: button.value, targets: [target, opens] }),
  ({ element, targets }, _previous, onCleanup) => {
    if (element === undefined) {
      return;
    }
    for (const item of targets) {
      if (item !== undefined) {
        featuresStore.addButton(item, element);
      }
    }
    onCleanup(() => {
      featuresStore.removeButton(element);
    });
  },
  { flush: "sync" },
);

onMounted(() => {
  // The content of a v-btn is in an element of its own, marked like this by Vuetify
  button.value =
    marker.value?.parentElement?.closest<HTMLElement>(":not([data-no-activator])") ?? undefined;
});

defineExpose({ button });
</script>

<template>
  <span
    ref="marker"
    :class="[$style.marker, { [$style.highlighted]: highlighted }]"
    :data-feature="target"
  >
    <span v-if="label" class="d-sr-only">{{ label }}</span>
    <span v-if="hasDot" :class="$style.dot" data-testid="featureDot" />
  </span>
</template>

<style module>
.marker {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
}
/* The shape of a v-btn is not on its content, which the marker takes it from */
:global(.v-btn__content):has(> .marker) {
  border-radius: inherit;
}
/* Inside the button: the toolbar cuts what goes past it */
.highlighted {
  background: rgba(var(--v-theme-accent), 0.35);
  box-shadow: inset 0 0 0 3px rgb(var(--v-theme-accent));
  animation: pulse 1s ease-in-out infinite alternate;
}
@keyframes pulse {
  to {
    background: rgba(var(--v-theme-accent), 0.1);
  }
}
@media (prefers-reduced-motion: reduce) {
  .highlighted {
    animation: none;
  }
}
/* Far enough from the corner for a round button not to cut it */
.dot {
  position: absolute;
  inset: var(--feature-dot-inset, 5px 5px auto auto);
  width: 10px;
  height: 10px;
  border: 2px solid rgb(var(--v-theme-surface));
  border-radius: 50%;
  background: rgb(var(--v-theme-accent));
}
</style>
