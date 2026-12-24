import {
  NEW_FEATURE,
  inPage,
  isShown,
  mountInPage,
  relaunchedFeaturesStore,
  wait,
} from "@ogw_tests/unit/helpers/features";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import FeatureVideoDialog from "@ogw_front/components/Feature/VideoDialog.vue";
import { setupActivePinia } from "@ogw_tests/utils";

const OPEN_MS = 500;
const VIDEO = { feature: NEW_FEATURE.id, start: 4 };

vi.setConfig({ testTimeout: 10_000 });
// Vuetify places its overlays from it
vi.stubGlobal("visualViewport", new EventTarget());

describe("feature video dialog", () => {
  beforeEach(() => {
    localStorage.clear();
    setupActivePinia();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  test("shows the enlarged video from where it was", async () => {
    const featuresStore = relaunchedFeaturesStore([NEW_FEATURE]);
    const wrapper = mountInPage(FeatureVideoDialog);

    expect(inPage("featureVideoDialog")).toBeNull();

    featuresStore.enlargedVideo = VIDEO;
    await wait(OPEN_MS);
    const video = inPage("featureVideo");
    video?.dispatchEvent(new Event("loadedmetadata"));

    expect(inPage("featureVideoDialog")?.textContent).toContain("Clipping Planes");
    expect(video?.getAttribute("src")).toBe("/clip.en.light.webm");
    expect(video).toHaveProperty("currentTime", VIDEO.start);
    expect(inPage("featureVideoEnlarge")).toBeNull();

    wrapper.unmount();
  });

  test("closes when its video cannot be read", async () => {
    const featuresStore = relaunchedFeaturesStore([NEW_FEATURE]);
    const wrapper = mountInPage(FeatureVideoDialog);
    featuresStore.enlargedVideo = VIDEO;
    await wait(OPEN_MS);

    inPage("featureVideo")?.dispatchEvent(new Event("error"));
    await wait(OPEN_MS);

    expect(isShown("featureVideoDialog")).toBe(false);

    wrapper.unmount();
  });

  test("closes with its button", async () => {
    const featuresStore = relaunchedFeaturesStore([NEW_FEATURE]);
    const wrapper = mountInPage(FeatureVideoDialog);
    featuresStore.enlargedVideo = VIDEO;
    await wait(OPEN_MS);

    inPage("featureVideoClose")?.click();
    await wait(OPEN_MS);

    expect(featuresStore.enlargedVideo).toBeUndefined();
    expect(isShown("featureVideoDialog")).toBe(false);

    wrapper.unmount();
  });
});
