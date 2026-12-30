import type { EnlargedVideo, Feature, FeatureId } from "@ogw_front/types/features";
import type { MaybeRefOrGetter } from "vue";
import { featureGroup } from "@ogw_front/utils/feature_ids";
import { useFeatureButtons } from "@ogw_front/composables/feature_buttons";
import { useFeatureDots } from "@ogw_front/composables/feature_dots";
import { useFeatureHighlight } from "@ogw_front/composables/feature_highlight";

// The features an app presents to its users: their card, their dot when they are new, and their buttons.
// An app that registers none keeps the tooltips of its buttons, without cards nor dots
const useFeaturesStore = defineStore("features", () => {
  const sources = shallowRef<MaybeRefOrGetter<Feature[]>[]>([]);
  const features = computed(() => sources.value.flatMap((source) => toValue(source)));
  // The feature whose button was the last one under the mouse or the focus
  const pointed = ref<FeatureId>();
  // The feature whose card is open, with the mouse on its way to it
  const approached = ref<FeatureId>();
  // Shown by FeatureVideoDialog, once in the app: the card it comes from closes, and its button may go away
  const enlargedVideo = shallowRef<EnlargedVideo>();

  // A getter for the features that change, such as the tools of the enabled extensions
  function register(source: MaybeRefOrGetter<Feature[]>): void {
    sources.value = [...sources.value, source];
  }

  function getFeature(id: FeatureId | undefined): Feature | undefined {
    return features.value.find((feature) => feature.id === id);
  }

  const { isInButtonOf, ...buttons } = useFeatureButtons(getFeature);

  // The button that opens a group with a single feature is the one of this feature
  function isButtonOf(id: FeatureId, element: Element): boolean {
    const group = featureGroup(id);
    const isAlone = features.value.every(
      (feature) => feature.id === id || featureGroup(feature.id) !== group,
    );
    return isInButtonOf(id, element) || (isAlone && isInButtonOf(group, element));
  }

  return {
    features,
    ...buttons,
    ...useFeatureHighlight(isButtonOf),
    pointed,
    approached,
    enlargedVideo,
    ...useFeatureDots(features),
    register,
    getFeature,
  };
});

export { useFeaturesStore };
