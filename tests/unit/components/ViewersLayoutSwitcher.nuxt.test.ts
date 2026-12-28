import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { mountInPage, relaunchedFeaturesStore, wait } from "@ogw_tests/unit/helpers/features";
import { FEATURES } from "#build/features";
import { MAX_VIEWERS } from "@ogw_internal/stores/viewers/types";
import ViewersLayoutSwitcher from "@ogw_front/components/Viewers/ViewersLayoutSwitcher.vue";
import { setupActivePinia } from "@ogw_tests/utils";
import { useViewersStore } from "@ogw_front/stores/viewers";

vi.setConfig({ testTimeout: 10_000 });
// Vuetify places its overlays from it
vi.stubGlobal("visualViewport", new EventTarget());

const CURRENT = "[data-testid='viewersLayoutCurrent']";
const DOT = "[data-testid='featureDot']";

function showViewers(count: number): void {
  useViewersStore().viewers = Array.from({ length: count }, (_unused, index) => ({
    id: `viewer_${index}`,
    name: `Viewer ${index}`,
    view_id: `${index}`,
  }));
}

describe("switcher of the viewers layout", () => {
  beforeEach(() => {
    localStorage.clear();
    setupActivePinia();
    vi.useFakeTimers();
    Element.prototype.scrollIntoView = vi.fn<() => void>();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  test("has a layout for each number of viewers", async () => {
    showViewers(MAX_VIEWERS);
    const wrapper = mountInPage(ViewersLayoutSwitcher);
    await wrapper.get(CURRENT).trigger("click");

    // Without the current one
    expect(wrapper.findAll("[data-testid^='viewersLayout_']")).toHaveLength(MAX_VIEWERS - 1);

    wrapper.unmount();
  });

  test("each layout offered is a feature", async () => {
    const featuresStore = relaunchedFeaturesStore(FEATURES);
    showViewers(1);
    const wrapper = mountInPage(ViewersLayoutSwitcher);

    await wrapper.get(CURRENT).trigger("click");
    await wait(0);

    expect(featuresStore.buttonOf("viewers.four")).toBe(
      wrapper.get("[data-testid='viewersLayout_4']").element,
    );
    expect(featuresStore.buttonOf("viewers.one")).toBeUndefined();

    wrapper.unmount();
  });

  test("its dot goes away with the ones of the layouts it offers", async () => {
    const featuresStore = relaunchedFeaturesStore(FEATURES);
    showViewers(1);
    const wrapper = mountInPage(ViewersLayoutSwitcher);
    await wait(0);

    expect(wrapper.find(`${CURRENT} ${DOT}`).exists()).toBe(true);

    for (const id of ["viewers.two", "viewers.three", "viewers.four"]) {
      featuresStore.markViewed(id);
    }
    await wait(0);

    expect(featuresStore.hasDot("viewers.sync")).toBe(true);
    expect(wrapper.find(`${CURRENT} ${DOT}`).exists()).toBe(false);

    wrapper.unmount();
  });

  test("shows the way to the sync, whose buttons come with a second viewer", async () => {
    const featuresStore = relaunchedFeaturesStore(FEATURES);
    showViewers(1);
    const wrapper = mountInPage(ViewersLayoutSwitcher);
    await wait(0);

    featuresStore.highlighted = "viewers.sync";
    await wait(0);

    expect(wrapper.find(`${CURRENT} [class*='highlighted']`).exists()).toBe(true);

    showViewers(2);
    await wait(0);

    expect(wrapper.find(`${CURRENT} [class*='highlighted']`).exists()).toBe(false);

    wrapper.unmount();
  });
});
