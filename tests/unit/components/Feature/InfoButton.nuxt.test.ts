import {
  NEW_FEATURE,
  VIEWED_FEATURE,
  mountInPage,
  relaunchedFeaturesStore,
} from "@ogw_tests/unit/helpers/features";
import { beforeEach, describe, expect, test } from "vitest";
import FeatureInfoButton from "@ogw_front/components/Feature/InfoButton.vue";
import { setupActivePinia } from "@ogw_tests/utils";

describe("info button of a feature", () => {
  beforeEach(() => {
    localStorage.clear();
    setupActivePinia();
  });

  test("in the panel of a feature, it is not new anymore", () => {
    const featuresStore = relaunchedFeaturesStore([NEW_FEATURE, VIEWED_FEATURE]);

    expect(featuresStore.hasDot(NEW_FEATURE.id)).toBe(true);

    const wrapper = mountInPage({
      components: { FeatureInfoButton },
      template: `<FeatureInfoButton feature="${NEW_FEATURE.id}" />`,
    });

    expect(featuresStore.hasDot(NEW_FEATURE.id)).toBe(false);

    wrapper.unmount();
  });

  test("in a list of features, it stays new until its card is shown", () => {
    const featuresStore = relaunchedFeaturesStore([NEW_FEATURE, VIEWED_FEATURE]);
    const wrapper = mountInPage({
      components: { FeatureInfoButton },
      template: `<FeatureInfoButton feature="${NEW_FEATURE.id}" listed />`,
    });

    expect(featuresStore.hasDot(NEW_FEATURE.id)).toBe(true);

    wrapper.unmount();
  });
});
