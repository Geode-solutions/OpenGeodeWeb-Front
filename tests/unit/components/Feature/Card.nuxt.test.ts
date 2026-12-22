import {
  NEW_FEATURE,
  OLD_FEATURE,
  inPage,
  mountCard,
  updatedFeaturesStore,
} from "@ogw_tests/unit/helpers/features";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";
import { setupActivePinia } from "@ogw_tests/utils";

vi.setConfig({ testTimeout: 10_000 });
// Vuetify places its overlays from it
vi.stubGlobal("visualViewport", new EventTarget());

describe("feature card", () => {
  beforeEach(() => {
    localStorage.clear();
    setupActivePinia();
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  test("shows the video, the description and that the feature is new", async () => {
    const featuresStore = updatedFeaturesStore([NEW_FEATURE]);
    const wrapper = mountCard();

    featuresStore.open(NEW_FEATURE.id);
    await flushPromises();

    expect(inPage("featureCard")?.textContent).toContain("Clipping Planes");
    expect(inPage("featureCard")?.textContent).toContain("New");
    expect(inPage("featureVideo")?.getAttribute("src")).toBe("/clip.light.webm");

    wrapper.unmount();
  });

  test("a feature without video keeps its title and description", async () => {
    const featuresStore = updatedFeaturesStore([OLD_FEATURE]);
    const wrapper = mountCard();

    featuresStore.open(OLD_FEATURE.id);
    await flushPromises();

    expect(inPage("featureCard")?.textContent).toContain("Measures the distance");
    expect(inPage("featureVideo")).toBeNull();

    wrapper.unmount();
  });

  test("a video that cannot be read is hidden", async () => {
    const featuresStore = updatedFeaturesStore([NEW_FEATURE]);
    const wrapper = mountCard();
    featuresStore.open(NEW_FEATURE.id);
    await flushPromises();

    inPage("featureVideo")?.dispatchEvent(new Event("error"));
    await flushPromises();

    expect(inPage("featureVideo")).toBeNull();
    expect(inPage("featureCard")?.textContent).toContain("Clipping Planes");

    wrapper.unmount();
  });

  test("closes with its cross", async () => {
    const featuresStore = updatedFeaturesStore([NEW_FEATURE]);
    const wrapper = mountCard();
    featuresStore.open(NEW_FEATURE.id);
    await flushPromises();

    inPage("featureCardClose")?.click();

    expect(featuresStore.opened).toBeUndefined();

    wrapper.unmount();
  });
});
