import {
  NEW_FEATURE,
  OLD_FEATURE,
  hintButton,
  inPage,
  mountHint,
  updatedFeaturesStore,
  wait,
} from "@ogw_tests/unit/helpers/features";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { setupActivePinia } from "@ogw_tests/utils";
import { useFeaturesStore } from "@ogw_front/stores/features";

const PASSING_MS = 200;
const VIEWED_MS = 600;
const CARD_MS = 1600;

vi.setConfig({ testTimeout: 10_000 });
// Vuetify places its overlays from it
vi.stubGlobal("visualViewport", new EventTarget());

describe("feature hint", () => {
  beforeEach(() => {
    localStorage.clear();
    setupActivePinia();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  test("shows the name and description of the feature", async () => {
    const wrapper = await mountHint("clippingPlanes");

    await hintButton(wrapper).trigger("mouseenter");
    await wait(PASSING_MS);

    expect(inPage("featureHint")?.textContent).toContain("Clipping Planes");
    expect(inPage("featureHint")?.textContent).toContain("look inside it");

    wrapper.unmount();
  });

  test("opens the card after a long stop only", async () => {
    const featuresStore = updatedFeaturesStore([NEW_FEATURE]);
    const wrapper = await mountHint(NEW_FEATURE.id);

    await hintButton(wrapper).trigger("mouseenter");
    await wait(VIEWED_MS);

    expect(featuresStore.opened).toBeUndefined();

    await wait(CARD_MS);

    expect(featuresStore.opened).toBe(NEW_FEATURE.id);

    wrapper.unmount();
  });

  test("a click cancels the card", async () => {
    const featuresStore = updatedFeaturesStore([NEW_FEATURE]);
    const wrapper = await mountHint(NEW_FEATURE.id);

    await hintButton(wrapper).trigger("mouseenter");
    await wait(PASSING_MS);
    await hintButton(wrapper).trigger("click");
    await wait(CARD_MS);

    expect(featuresStore.opened).toBeUndefined();

    wrapper.unmount();
  });

  test("the card does not open under a mouse button being pressed", async () => {
    const featuresStore = updatedFeaturesStore([NEW_FEATURE]);
    const wrapper = await mountHint(NEW_FEATURE.id);

    await hintButton(wrapper).trigger("mouseenter");
    await wait(PASSING_MS);
    await hintButton(wrapper).trigger("pointerdown");
    await wait(CARD_MS);

    expect(featuresStore.opened).toBeUndefined();

    wrapper.unmount();
  });

  test("the card does not open again on the button that stays under the mouse", async () => {
    const featuresStore = updatedFeaturesStore([NEW_FEATURE]);
    const wrapper = await mountHint(NEW_FEATURE.id);
    const button = hintButton(wrapper);
    await button.trigger("mouseenter");
    await wait(CARD_MS);
    await button.trigger("mouseleave");

    featuresStore.close();
    await button.trigger("mouseenter");
    await wait(CARD_MS);

    expect(featuresStore.opened).toBeUndefined();

    await button.trigger("mouseleave");
    await wait(PASSING_MS);
    await button.trigger("mouseenter");
    await wait(CARD_MS);

    expect(featuresStore.opened).toBe(NEW_FEATURE.id);

    wrapper.unmount();
  });

  test("an app without features has no card", async () => {
    const wrapper = await mountHint("clippingPlanes");

    await hintButton(wrapper).trigger("mouseenter");
    await wait(CARD_MS);

    expect(useFeaturesStore().opened).toBeUndefined();

    wrapper.unmount();
  });

  test("the dot of a new feature goes away after half a second", async () => {
    updatedFeaturesStore([NEW_FEATURE]);
    const wrapper = await mountHint(NEW_FEATURE.id);
    const button = hintButton(wrapper);

    await button.trigger("mouseenter");
    await wait(PASSING_MS);
    await button.trigger("mouseleave");
    await wait(VIEWED_MS);

    expect(wrapper.find("[data-testid='featureDot']").exists()).toBe(true);

    await button.trigger("mouseenter");
    await wait(VIEWED_MS);

    expect(wrapper.find("[data-testid='featureDot']").exists()).toBe(false);

    wrapper.unmount();
  });

  test("a feature of the previous version has no dot", async () => {
    updatedFeaturesStore([OLD_FEATURE]);
    const wrapper = await mountHint(OLD_FEATURE.id);

    expect(wrapper.find("[data-testid='featureDot']").exists()).toBe(false);

    wrapper.unmount();
  });

  test("gives its button to the search while it is on the page", async () => {
    const featuresStore = updatedFeaturesStore([OLD_FEATURE]);
    const wrapper = await mountHint(OLD_FEATURE.id);

    expect(featuresStore.buttonOf(OLD_FEATURE.id)).toBe(hintButton(wrapper).element);

    wrapper.unmount();

    expect(featuresStore.buttonOf(OLD_FEATURE.id)).toBeUndefined();
  });
});
