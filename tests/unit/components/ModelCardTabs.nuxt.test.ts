import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { mountInPage, relaunchedFeaturesStore, wait } from "@ogw_tests/unit/helpers/features";
import { MODEL_TAB_SETTINGS } from "@ogw_front/utils/data_style_features";
import ModelCardTabs from "@ogw_front/components/Viewer/Generic/Model/ModelCardTabs.vue";
import { setupActivePinia } from "@ogw_tests/utils";

const TABS = [
  { label: "Model", value: "model", testId: "modelTab_model" },
  { label: "Blocks", value: "type", testId: "modelTab_type" },
  { label: "Block", value: "component", testId: "modelTab_component" },
];
const FEATURES = [
  { id: "dataStyle.visibility.model" },
  { id: "dataStyle.visibility.type" },
  { id: "dataStyle.visibility.component" },
  { id: "dataStyle.coloring.component" },
];

vi.setConfig({ testTimeout: 10_000 });

function mountTabs(features: typeof MODEL_TAB_SETTINGS): ReturnType<typeof mountInPage> {
  return mountInPage({
    components: { ModelCardTabs },
    setup: () => ({ tabs: TABS, features }),
    template: `<ModelCardTabs :tabs="tabs" :features="features" model-value="model" />`,
  });
}

describe("tabs of a model", () => {
  beforeEach(() => {
    localStorage.clear();
    setupActivePinia();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("each tab has a dot until its own features are viewed", async () => {
    const featuresStore = relaunchedFeaturesStore(FEATURES);
    const wrapper = mountTabs(MODEL_TAB_SETTINGS);

    featuresStore.markViewed("dataStyle.visibility.type");
    featuresStore.markViewed("dataStyle.visibility.component");
    await wait(0);
    const dottedTabs = wrapper
      .findAll("button:has([data-testid='featureDot'])")
      .map((tab) => tab.text());

    expect(dottedTabs).toStrictEqual(["Model", "Block"]);

    wrapper.unmount();
  });

  test("the tabs without features have no dot", () => {
    relaunchedFeaturesStore(FEATURES);
    const wrapper = mountTabs({});

    expect(wrapper.findAll("[data-feature]")).toHaveLength(0);

    wrapper.unmount();
  });

  test("the features of a tab leave its text alone", () => {
    relaunchedFeaturesStore(FEATURES);
    const wrapper = mountTabs(MODEL_TAB_SETTINGS);

    expect(wrapper.findAll("button").map((tab) => tab.text())).toStrictEqual([
      "Model",
      "Blocks",
      "Block",
    ]);

    wrapper.unmount();
  });
});
