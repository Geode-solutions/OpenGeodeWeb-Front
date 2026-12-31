import {
  NEW_FEATURE,
  VIEWED_FEATURE,
  buttonIn,
  inPage,
  isShown,
  mountButton,
  mountFeatureButton,
  pointAt,
  relaunchedFeaturesStore,
  wait,
} from "@ogw_tests/unit/helpers/features";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { setupActivePinia } from "@ogw_tests/utils";

const PASSING_MS = 200;
const VIEWED_MS = 600;
const CARD_MS = 1600;

vi.setConfig({ testTimeout: 10_000 });
// Vuetify places its overlays from it
vi.stubGlobal("visualViewport", new EventTarget());

describe("feature tooltip", () => {
  beforeEach(() => {
    localStorage.clear();
    setupActivePinia();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  test("only shows the name of the feature", async () => {
    const wrapper = await mountFeatureButton(NEW_FEATURE.id);

    await pointAt(buttonIn(wrapper));
    await wait(PASSING_MS);

    expect(inPage("featureTooltip")?.textContent.trim()).toBe("Clipping Planes");

    wrapper.unmount();
  });

  test("shows the detail of the button under the name", async () => {
    const wrapper = await mountButton(
      `<FeatureTooltip feature="${NEW_FEATURE.id}" detail="WGS 84" />`,
    );

    await pointAt(buttonIn(wrapper));
    await wait(PASSING_MS);

    expect(inPage("featureTooltip")?.textContent).toContain("Clipping Planes");
    expect(inPage("featureTooltip")?.textContent).toContain("WGS 84");

    wrapper.unmount();
  });

  test("the card takes the place of the tooltip after a long stop only", async () => {
    relaunchedFeaturesStore([NEW_FEATURE]);
    const wrapper = await mountFeatureButton(NEW_FEATURE.id);

    await pointAt(buttonIn(wrapper));
    await wait(VIEWED_MS);

    expect(isShown("featureCard")).toBe(false);

    await wait(CARD_MS);

    expect(isShown("featureCard")).toBe(true);
    expect(isShown("featureTooltip")).toBe(false);

    wrapper.unmount();
  });

  test("the tooltip does not come back once the card is closed", async () => {
    relaunchedFeaturesStore([NEW_FEATURE]);
    const wrapper = await mountFeatureButton(NEW_FEATURE.id);
    await pointAt(buttonIn(wrapper));
    await wait(CARD_MS);

    await buttonIn(wrapper).trigger("mouseleave");
    await wait(CARD_MS);

    expect(isShown("featureCard")).toBe(false);
    expect(isShown("featureTooltip")).toBe(false);

    wrapper.unmount();
  });

  test("the card closes as soon as another button is pointed", async () => {
    const featuresStore = relaunchedFeaturesStore([NEW_FEATURE, VIEWED_FEATURE]);
    const wrapper = await mountFeatureButton(NEW_FEATURE.id);
    await pointAt(buttonIn(wrapper));
    await wait(CARD_MS);

    featuresStore.pointed = VIEWED_FEATURE.id;
    await wait(0);

    expect(isShown("featureCard")).toBe(false);
    expect(isShown("featureTooltip")).toBe(false);

    wrapper.unmount();
  });

  test.each(["pointerdown", "click"])("a %s cancels the card", async (event) => {
    relaunchedFeaturesStore([NEW_FEATURE]);
    const wrapper = await mountFeatureButton(NEW_FEATURE.id);

    await pointAt(buttonIn(wrapper));
    await wait(PASSING_MS);
    await buttonIn(wrapper).trigger(event);
    await wait(CARD_MS);

    expect(isShown("featureCard")).toBe(false);

    await buttonIn(wrapper).trigger("mouseleave");
    await wait(PASSING_MS);
    await pointAt(buttonIn(wrapper));
    await wait(CARD_MS);

    expect(isShown("featureCard")).toBe(true);

    wrapper.unmount();
  });

  test("a click on the button closes its card", async () => {
    relaunchedFeaturesStore([NEW_FEATURE]);
    const wrapper = await mountFeatureButton(NEW_FEATURE.id);
    await pointAt(buttonIn(wrapper));
    await wait(CARD_MS);

    await buttonIn(wrapper).trigger("click");
    await wait(CARD_MS);

    expect(isShown("featureCard")).toBe(false);

    wrapper.unmount();
  });

  test("an app without features has no card", async () => {
    const wrapper = await mountFeatureButton(NEW_FEATURE.id);

    await pointAt(buttonIn(wrapper));
    await wait(CARD_MS);

    expect(isShown("featureCard")).toBe(false);

    wrapper.unmount();
  });

  test("the dot of a new feature goes away after half a second", async () => {
    relaunchedFeaturesStore([NEW_FEATURE]);
    const wrapper = await mountFeatureButton(NEW_FEATURE.id);
    const button = buttonIn(wrapper);

    await pointAt(button);
    await wait(PASSING_MS);
    await button.trigger("mouseleave");
    await wait(VIEWED_MS);

    expect(wrapper.find("[data-testid='featureDot']").exists()).toBe(true);

    await pointAt(button);
    await wait(VIEWED_MS);

    expect(wrapper.find("[data-testid='featureDot']").exists()).toBe(false);

    wrapper.unmount();
  });

  test("a feature viewed before this launch has no dot", async () => {
    relaunchedFeaturesStore([VIEWED_FEATURE]);
    const wrapper = await mountFeatureButton(VIEWED_FEATURE.id);

    expect(wrapper.find("[data-testid='featureDot']").exists()).toBe(false);

    wrapper.unmount();
  });

  test("gives its button to the search while it is on the page", async () => {
    const featuresStore = relaunchedFeaturesStore([VIEWED_FEATURE]);
    const wrapper = await mountFeatureButton(VIEWED_FEATURE.id);

    expect(featuresStore.buttonOf(VIEWED_FEATURE.id)).toBe(buttonIn(wrapper).element);

    wrapper.unmount();

    expect(featuresStore.buttonOf(VIEWED_FEATURE.id)).toBeUndefined();
  });

  test("stays quiet under a mouse on its way to the card of another button", async () => {
    const featuresStore = relaunchedFeaturesStore([NEW_FEATURE, VIEWED_FEATURE]);
    featuresStore.pointed = VIEWED_FEATURE.id;
    featuresStore.approached = VIEWED_FEATURE.id;
    const wrapper = await mountFeatureButton(NEW_FEATURE.id);

    await pointAt(buttonIn(wrapper));
    await wait(PASSING_MS);

    expect(isShown("featureTooltip")).toBe(false);
    expect(featuresStore.pointed).toBe(VIEWED_FEATURE.id);

    featuresStore.approached = undefined;
    await wait(PASSING_MS);

    expect(isShown("featureTooltip")).toBe(true);
    expect(featuresStore.pointed).toBe(NEW_FEATURE.id);

    wrapper.unmount();
  });

  test("stays closed when the button slides under a still mouse", async () => {
    relaunchedFeaturesStore([NEW_FEATURE]);
    const wrapper = await mountFeatureButton(NEW_FEATURE.id);

    await buttonIn(wrapper).trigger("mouseenter");
    await wait(CARD_MS);

    expect(isShown("featureTooltip")).toBe(false);
    expect(isShown("featureCard")).toBe(false);

    wrapper.unmount();
  });
});
