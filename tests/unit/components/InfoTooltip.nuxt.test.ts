import {
  NEW_FEATURE,
  buttonIn,
  inPage,
  mountButton,
  relaunchedFeaturesStore,
  wait,
} from "@ogw_tests/unit/helpers/features";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { setupActivePinia } from "@ogw_tests/utils";

const HOVER_MS = 200;
const CARD_MS = 2000;
const TEXT = "Opens the tools";
const OPENER = `<InfoTooltip text="${TEXT}" opens="viewerTools" />`;

vi.setConfig({ testTimeout: 10_000 });
// Vuetify places its overlays from it
vi.stubGlobal("visualViewport", new EventTarget());

describe("info tooltip", () => {
  beforeEach(() => {
    localStorage.clear();
    setupActivePinia();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  test("shows its text, without any card", async () => {
    relaunchedFeaturesStore([NEW_FEATURE]);
    const wrapper = await mountButton(OPENER);

    await buttonIn(wrapper).trigger("mouseenter");
    await wait(HOVER_MS);

    expect(inPage("infoTooltip")?.textContent).toContain(TEXT);

    await wait(CARD_MS);

    expect(inPage("featureCard")).toBeNull();

    wrapper.unmount();
  });

  test("the button that opens a group has a dot until its features are viewed", async () => {
    const featuresStore = relaunchedFeaturesStore([NEW_FEATURE]);
    const wrapper = await mountButton(OPENER);

    await buttonIn(wrapper).trigger("mouseenter");
    await wait(CARD_MS);

    expect(wrapper.find("[data-testid='featureDot']").exists()).toBe(true);

    featuresStore.markViewed(NEW_FEATURE.id);
    await wait(0);

    expect(wrapper.find("[data-testid='featureDot']").exists()).toBe(false);

    wrapper.unmount();
  });

  test("has no dot without a group", async () => {
    relaunchedFeaturesStore([NEW_FEATURE]);
    const wrapper = await mountButton(`<InfoTooltip text="${TEXT}" />`);

    expect(wrapper.find("[data-testid='featureDot']").exists()).toBe(false);

    wrapper.unmount();
  });

  test("stands out for a feature that has no button on the page", async () => {
    const featuresStore = relaunchedFeaturesStore([NEW_FEATURE]);
    const wrapper = await mountButton(OPENER);
    const marker = wrapper.find("[data-feature='viewerTools']");
    const classes = marker.classes();

    featuresStore.highlighted = NEW_FEATURE.id;
    await wait(0);

    expect(marker.classes()).not.toStrictEqual(classes);

    featuresStore.addButton(NEW_FEATURE.id, document.createElement("button"));
    await wait(0);

    expect(marker.classes()).toStrictEqual(classes);

    wrapper.unmount();
  });

  test("leaves the highlight to the closest button that leads to the feature", async () => {
    const featuresStore = relaunchedFeaturesStore([NEW_FEATURE]);
    const wrapper = await mountButton(
      `<InfoTooltip text="${TEXT}" opens="dataStyle" :features="['dataStyle.coloring']" />`,
    );
    const marker = wrapper.find("[data-feature='dataStyle']");
    const classes = marker.classes();

    featuresStore.highlighted = "dataStyle.coloring.vertex";
    await wait(0);

    expect(marker.classes()).not.toStrictEqual(classes);

    featuresStore.addButton("dataStyle.coloring", document.createElement("button"));
    await wait(0);

    expect(marker.classes()).toStrictEqual(classes);

    wrapper.unmount();
  });

  test("leaves the features of its group that another button opens", async () => {
    const featuresStore = relaunchedFeaturesStore([NEW_FEATURE]);
    const wrapper = await mountButton(
      `<InfoTooltip text="${TEXT}" opens="viewerTools" :features="['viewerTools.ruler']" />`,
    );
    const marker = wrapper.find("[data-feature='viewerTools']");
    const classes = marker.classes();

    featuresStore.highlighted = NEW_FEATURE.id;
    await wait(0);

    expect(marker.classes()).toStrictEqual(classes);
    expect(wrapper.find("[data-testid='featureDot']").exists()).toBe(false);

    featuresStore.highlighted = "viewerTools.ruler";
    await wait(0);

    expect(marker.classes()).not.toStrictEqual(classes);

    wrapper.unmount();
  });
});
