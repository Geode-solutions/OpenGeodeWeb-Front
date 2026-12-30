// Third party imports
import { type DOMWrapper, flushPromises, mount } from "@vue/test-utils";
import { vi } from "vitest";

// Local imports
import type { Feature, FeatureId } from "@ogw_front/types/features";
import FeatureInfoButton from "@ogw_front/components/Feature/InfoButton.vue";
import FeatureTooltip from "@ogw_front/components/FeatureTooltip.vue";
import InfoTooltip from "@ogw_front/components/InfoTooltip.vue";
import { useFeaturesStore } from "@ogw_front/stores/features";
import { vuetify } from "@ogw_tests/utils";

// What vue-i18n adds to the templates
const TRANSLATE = "$t";
const ENGLISH = "en";
const FRENCH = "fr";
const NEW_FEATURE: Feature = {
  id: "viewerTools.clippingPlanes",
  videos: {
    [ENGLISH]: { light: "/clip.en.light.webm", dark: "/clip.en.dark.webm" },
    [FRENCH]: { light: "/clip.fr.light.webm", dark: "/clip.fr.dark.webm" },
  },
};
const VIEWED_FEATURE: Feature = { id: "viewerTools.ruler" };

// The store of an app launched again after its user viewed the second feature
function relaunchedFeaturesStore(features: Feature[]): ReturnType<typeof useFeaturesStore> {
  localStorage.setItem(
    "ogw-features",
    JSON.stringify({ dots: "viewed", viewed: { viewerTools: { ruler: true } } }),
  );
  const featuresStore = useFeaturesStore();
  featuresStore.register(features);
  return featuresStore;
}

type Wrapper = ReturnType<typeof mount>;

function mountInPage(component: object): Wrapper {
  return mount(component, {
    attachTo: document.body,
    global: {
      plugins: [vuetify],
      mocks: {
        [TRANSLATE]: (key: string, values: Record<string, string> = {}): string =>
          useNuxtApp().$i18n.t(key, values),
      },
    },
  });
}

// A button with its tooltip, which listens to the button from the next tick
async function mountButton(tooltip: string): Promise<Wrapper> {
  const wrapper = mountInPage({
    components: { FeatureTooltip, InfoTooltip },
    template: `<v-btn data-testid="button">${tooltip}</v-btn>`,
  });
  await flushPromises();
  return wrapper;
}

async function mountFeatureButton(feature: FeatureId): Promise<Wrapper> {
  const wrapper = await mountButton(`<FeatureTooltip feature="${feature}" />`);
  return wrapper;
}

async function mountInfoButton(feature: FeatureId): Promise<Wrapper> {
  const wrapper = mountInPage({
    components: { FeatureInfoButton },
    template: `<FeatureInfoButton feature="${feature}" data-testid="button" />`,
  });
  await flushPromises();
  return wrapper;
}

// The mouse that comes over a button also moves on it
async function pointAt(target: DOMWrapper<Element>): Promise<void> {
  await target.trigger("mouseenter");
  await target.trigger("mousemove");
}

// Lets the fake time run, then the page react to it
async function wait(milliseconds: number): Promise<void> {
  await vi.advanceTimersByTimeAsync(milliseconds);
  await flushPromises();
}

function buttonIn(wrapper: Wrapper): DOMWrapper<Element> {
  return wrapper.find("[data-testid='button']");
}

function inPage(testId: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-testid='${testId}']`);
}

// A closed overlay stays in the page, hidden, until the end of its transition
function isShown(testId: string): boolean {
  const element = inPage(testId);
  return element !== null && element.closest("[style*='display: none']") === null;
}

export {
  NEW_FEATURE,
  VIEWED_FEATURE,
  buttonIn,
  inPage,
  isShown,
  mountButton,
  mountFeatureButton,
  mountInPage,
  mountInfoButton,
  pointAt,
  relaunchedFeaturesStore,
  wait,
};
