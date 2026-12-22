import type { Feature, FeatureId } from "@ogw_front/types/features";
import type { MaybeRefOrGetter } from "vue";
import { useFeatureDots } from "@ogw_front/composables/feature_dots";

// The features an app presents to its users: their card, their dot when they are new, and their buttons.
// An app that registers none keeps the tooltips of its buttons, without cards nor dots
const useFeaturesStore = defineStore("features", () => {
  const sources = shallowRef<MaybeRefOrGetter<Feature[]>[]>([]);
  const features = computed(() => sources.value.flatMap((source) => toValue(source)));
  // The feature whose card is open
  const opened = ref<FeatureId>();
  // The feature whose button stands out, from the results of a search
  const highlighted = ref<FeatureId>();
  // The buttons on the page: each viewer has its own toolbar
  const buttons = shallowReactive(new Map<HTMLElement, FeatureId>());

  // A getter for the features that change, such as the tools of the enabled extensions
  function register(source: MaybeRefOrGetter<Feature[]>): void {
    sources.value = [...sources.value, source];
  }

  function getFeature(id: FeatureId | undefined): Feature | undefined {
    return features.value.find((feature) => feature.id === id);
  }

  function open(id: FeatureId): void {
    opened.value = getFeature(id)?.id;
  }

  function close(): void {
    opened.value = undefined;
  }

  function addButton(id: FeatureId, button: HTMLElement): void {
    buttons.set(button, id);
  }

  function removeButton(button: HTMLElement): void {
    buttons.delete(button);
  }

  function buttonOf(id: FeatureId): HTMLElement | undefined {
    return [...buttons].find(([, feature]) => feature === id)?.[0];
  }

  return {
    features,
    opened,
    highlighted,
    ...useFeatureDots(features),
    register,
    getFeature,
    open,
    close,
    addButton,
    removeButton,
    buttonOf,
  };
});

export { useFeaturesStore };
