import {
  NEW_FEATURE,
  VIEWED_FEATURE,
  buttonIn,
  inPage,
  isShown,
  mountInfoButton,
  relaunchedFeaturesStore,
  wait,
} from "@ogw_tests/unit/helpers/features";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { setupActivePinia } from "@ogw_tests/utils";
import { useLanguage } from "@ogw_front/composables/language";

const OPEN_MS = 300;
// Less than the time the card waits for the mouse, then more
const CROSSING_MS = 100;
const LEFT_MS = 1000;
// The mouse that comes closer to the card, at the left of the page
const START_PX = 600;
const STEP_PX = 200;
const STEPS = [1, 2, 3];
const STEP_MS = 260;
// How far the video is when it is enlarged
const SEEN_S = 4;

vi.setConfig({ testTimeout: 10_000 });
// Vuetify places its overlays from it
vi.stubGlobal("visualViewport", new EventTarget());

function moveOverCard(event: "mouseenter" | "mouseleave"): void {
  inPage("featureCard")?.dispatchEvent(new MouseEvent(event));
}

async function openCard(feature: string): Promise<Awaited<ReturnType<typeof mountInfoButton>>> {
  const wrapper = await mountInfoButton(feature);
  await buttonIn(wrapper).trigger("mouseenter");
  await wait(OPEN_MS);
  return wrapper;
}

describe("feature card", () => {
  beforeEach(() => {
    localStorage.clear();
    setupActivePinia();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  test("shows the video, the long text and that the feature is new", async () => {
    const featuresStore = relaunchedFeaturesStore([NEW_FEATURE]);
    const wrapper = await openCard(NEW_FEATURE.id);

    expect(inPage("featureCard")?.textContent).toContain("Clipping Planes");
    expect(inPage("featureCard")?.textContent).toContain("New");
    expect(inPage("featureCard")?.textContent).toContain("type its origin and its normal");
    expect(inPage("featureVideo")?.getAttribute("src")).toBe("/clip.en.light.webm");
    expect(featuresStore.hasDot(NEW_FEATURE.id)).toBe(false);

    wrapper.unmount();
  });

  test("shows the video in the language of the interface", async () => {
    relaunchedFeaturesStore([NEW_FEATURE]);
    const { setLanguage } = useLanguage();
    await setLanguage("fr");
    const wrapper = await openCard(NEW_FEATURE.id);

    expect(inPage("featureVideo")?.getAttribute("src")).toBe("/clip.fr.light.webm");

    wrapper.unmount();
    await setLanguage("en");
  });

  test.each([
    ["the button", "featureVideoEnlarge", "click"],
    ["a double click", "featureVideo", "dblclick"],
  ])("%s enlarges the video from where it is, and closes the card", async (_, target, event) => {
    const featuresStore = relaunchedFeaturesStore([NEW_FEATURE]);
    const wrapper = await openCard(NEW_FEATURE.id);
    vi.spyOn(HTMLMediaElement.prototype, "currentTime", "get").mockReturnValue(SEEN_S);

    inPage(target)?.dispatchEvent(new MouseEvent(event, { bubbles: true }));
    await wait(LEFT_MS);

    expect(featuresStore.enlargedVideo).toStrictEqual({
      feature: NEW_FEATURE.id,
      start: SEEN_S,
    });
    expect(isShown("featureCard")).toBe(false);

    wrapper.unmount();
  });

  test("closes by itself when the mouse leaves the button", async () => {
    relaunchedFeaturesStore([NEW_FEATURE]);
    const wrapper = await openCard(NEW_FEATURE.id);

    await buttonIn(wrapper).trigger("mouseleave");
    await wait(LEFT_MS);

    expect(isShown("featureCard")).toBe(false);

    wrapper.unmount();
  });

  test("stays open while the mouse is on it", async () => {
    relaunchedFeaturesStore([NEW_FEATURE]);
    const wrapper = await openCard(NEW_FEATURE.id);

    await buttonIn(wrapper).trigger("mouseleave");
    await wait(CROSSING_MS);
    moveOverCard("mouseenter");
    await wait(LEFT_MS);

    expect(isShown("featureCard")).toBe(true);

    moveOverCard("mouseleave");
    await wait(LEFT_MS);

    expect(isShown("featureCard")).toBe(false);

    wrapper.unmount();
  });

  test("stays open while the mouse comes closer to it, longer than the closing delay", async () => {
    const featuresStore = relaunchedFeaturesStore([NEW_FEATURE]);
    const wrapper = await openCard(NEW_FEATURE.id);

    await buttonIn(wrapper).trigger("mouseleave", { clientX: START_PX });
    for (const step of STEPS) {
      const clientX = START_PX - step * STEP_PX;
      globalThis.dispatchEvent(new PointerEvent("pointermove", { clientX }));
      // oxlint-disable-next-line no-await-in-loop
      await wait(STEP_MS);
    }

    expect(isShown("featureCard")).toBe(true);
    expect(featuresStore.approached).toBe(NEW_FEATURE.id);

    await wait(LEFT_MS);

    expect(isShown("featureCard")).toBe(false);
    expect(featuresStore.approached).toBeUndefined();

    wrapper.unmount();
  });

  test("moving along the video out of the card closes it once the mouse button is released", async () => {
    relaunchedFeaturesStore([NEW_FEATURE]);
    const wrapper = await openCard(NEW_FEATURE.id);
    await buttonIn(wrapper).trigger("mouseleave");
    moveOverCard("mouseenter");

    inPage("featureVideo")?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    moveOverCard("mouseleave");
    await wait(LEFT_MS);

    expect(isShown("featureCard")).toBe(true);

    globalThis.dispatchEvent(new PointerEvent("pointerup"));
    await wait(LEFT_MS);

    expect(isShown("featureCard")).toBe(false);

    wrapper.unmount();
  });

  test("opens with a click, without a mouse to stay on the button", async () => {
    relaunchedFeaturesStore([NEW_FEATURE]);
    const wrapper = await mountInfoButton(NEW_FEATURE.id);

    await buttonIn(wrapper).trigger("click");
    await wait(LEFT_MS);

    expect(isShown("featureCard")).toBe(true);

    wrapper.unmount();
  });

  test("a feature without video keeps its title and description", async () => {
    relaunchedFeaturesStore([VIEWED_FEATURE]);
    const wrapper = await openCard(VIEWED_FEATURE.id);

    expect(inPage("featureCard")?.textContent).toContain("Click two points");
    expect(inPage("featureVideo")).toBeNull();

    wrapper.unmount();
  });

  test("a video that cannot be read is hidden", async () => {
    relaunchedFeaturesStore([NEW_FEATURE]);
    const wrapper = await openCard(NEW_FEATURE.id);

    inPage("featureVideo")?.dispatchEvent(new Event("error"));
    await wait(0);

    expect(inPage("featureVideo")).toBeNull();
    expect(inPage("featureCard")?.textContent).toContain("Clipping Planes");

    wrapper.unmount();
  });

  test("a feature the app does not have has no info button", async () => {
    relaunchedFeaturesStore([VIEWED_FEATURE]);
    const wrapper = await mountInfoButton(NEW_FEATURE.id);

    expect(buttonIn(wrapper).exists()).toBe(false);

    wrapper.unmount();
  });
});
