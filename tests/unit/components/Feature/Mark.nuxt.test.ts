import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { mountInPage, relaunchedFeaturesStore, wait } from "@ogw_tests/unit/helpers/features";
import type { FeatureId } from "@ogw_front/types/features";
import FeatureMark from "@ogw_front/components/Feature/Mark.vue";
import { setupActivePinia } from "@ogw_tests/utils";

const COLORING = "dataStyle.coloring";
const BY_TYPE = "dataStyle.coloring.type";
const VERTEX = "dataStyle.coloring.vertex";
const FEATURES = [{ id: COLORING }, { id: BY_TYPE }, { id: VERTEX }];

vi.setConfig({ testTimeout: 10_000 });

function mountMark(attributes: string): ReturnType<typeof mountInPage> {
  return mountInPage({
    components: { FeatureMark },
    template: `<button><FeatureMark ${attributes} /></button>`,
  });
}

function isHighlighted(wrapper: ReturnType<typeof mountInPage>): boolean {
  return wrapper.find("[class*='highlighted']").exists();
}

describe("mark of a feature", () => {
  beforeEach(() => {
    localStorage.clear();
    setupActivePinia();
    vi.useFakeTimers();
    Element.prototype.scrollIntoView = vi.fn<() => void>();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test.each<[string, FeatureId]>([
    ["its own feature", BY_TYPE],
    ["a feature it leads to under another name", VERTEX],
  ])("stands out for %s", async (_case, feature) => {
    const featuresStore = relaunchedFeaturesStore(FEATURES);
    const wrapper = mountMark(`target="${BY_TYPE}" opens="${COLORING}"`);
    await wait(0);

    featuresStore.highlighted = feature;
    await wait(0);

    expect(isHighlighted(wrapper)).toBe(true);

    wrapper.unmount();
  });

  test("stands out for a feature of its menu that is named after another group", async () => {
    const featuresStore = relaunchedFeaturesStore([{ id: VERTEX, menus: ["create"] }]);
    const wrapper = mountMark('target="create"');
    await wait(0);

    featuresStore.highlighted = VERTEX;
    await wait(0);

    expect(isHighlighted(wrapper)).toBe(true);

    wrapper.unmount();
  });

  test("does not stand out for a feature of a closed menu", async () => {
    const featuresStore = relaunchedFeaturesStore(FEATURES);
    const wrapper = mountMark('target="viewerTools"');
    await wait(0);

    featuresStore.highlighted = VERTEX;
    await wait(0);

    expect(isHighlighted(wrapper)).toBe(false);

    wrapper.unmount();
  });

  test("leaves a closer button stand out", async () => {
    const featuresStore = relaunchedFeaturesStore(FEATURES);
    const wrapper = mountMark(`target="${BY_TYPE}" opens="${COLORING}"`);
    const closer = mountMark(`target="${VERTEX}"`);
    await wait(0);

    featuresStore.highlighted = VERTEX;
    await wait(0);

    expect(isHighlighted(wrapper)).toBe(false);
    expect(isHighlighted(closer)).toBe(true);

    wrapper.unmount();
    closer.unmount();
  });

  test("follows its button to another feature, then leaves the page with it", async () => {
    const featuresStore = relaunchedFeaturesStore(FEATURES);
    const target = ref(BY_TYPE);
    const wrapper = mountInPage({
      components: { FeatureMark },
      setup: () => ({ target }),
      template: `<button><FeatureMark :target="target" /></button>`,
    });

    expect(featuresStore.buttonOf(BY_TYPE)).toBe(wrapper.element);

    target.value = VERTEX;
    await wait(0);

    expect(featuresStore.buttonOf(BY_TYPE)).toBeUndefined();
    expect(featuresStore.buttonOf(VERTEX)).toBe(wrapper.element);

    wrapper.unmount();

    expect(featuresStore.buttonOf(VERTEX)).toBeUndefined();
  });

  test("a setting listed with its parts has no dot of its own", async () => {
    const featuresStore = relaunchedFeaturesStore(FEATURES);
    const wrapper = mountMark(`target="dataStyle" :features="['${COLORING}', '${BY_TYPE}']"`);

    featuresStore.markViewed(BY_TYPE);
    await wait(0);

    expect(featuresStore.hasDot(COLORING)).toBe(true);
    expect(wrapper.find("[data-testid='featureDot']").exists()).toBe(false);

    wrapper.unmount();
  });
});
