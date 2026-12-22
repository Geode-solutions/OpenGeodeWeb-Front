// Third party imports
import { type DOMWrapper, flushPromises, mount } from "@vue/test-utils";
import { vi } from "vitest";

// Local imports
import type { Feature } from "@ogw_front/types/features";
import FeatureCard from "@ogw_front/components/Feature/Card.vue";
import FeatureHint from "@ogw_front/components/Feature/Hint.vue";
import { useFeaturesStore } from "@ogw_front/stores/features";
import { vuetify } from "@ogw_tests/utils";

// What vue-i18n adds to the templates
const TRANSLATE = "$t";
const PREVIOUS_VERSION = "1.0.0";
const CURRENT_VERSION = "2.0.0";
const NEW_FEATURE: Feature = {
  id: "clippingPlanes",
  since: "1.1.0",
  video: { light: "/clip.light.webm", dark: "/clip.dark.webm" },
};
const OLD_FEATURE: Feature = { id: "ruler", since: "0.9.0" };

// The store of an app updated from the previous version to the current one
function updatedFeaturesStore(features: Feature[]): ReturnType<typeof useFeaturesStore> {
  const featuresStore = useFeaturesStore();
  featuresStore.setAppVersion(PREVIOUS_VERSION);
  featuresStore.setAppVersion(CURRENT_VERSION);
  featuresStore.register(features);
  return featuresStore;
}

type Wrapper = ReturnType<typeof mount>;

function mountInPage(component: object): Wrapper {
  return mount(component, {
    attachTo: document.body,
    global: {
      plugins: [vuetify],
      mocks: { [TRANSLATE]: (key: string): string => useNuxtApp().$i18n.t(key) },
    },
  });
}

// A button with its hint, which listens to the button from the next tick
async function mountHint(feature: string): Promise<Wrapper> {
  const wrapper = mountInPage({
    components: { FeatureHint },
    template: `<v-btn data-testid="button"><FeatureHint feature="${feature}" /></v-btn>`,
  });
  await flushPromises();
  return wrapper;
}

function mountCard(): Wrapper {
  return mountInPage(FeatureCard);
}

// Lets the fake time run, then the page react to it
async function wait(milliseconds: number): Promise<void> {
  await vi.advanceTimersByTimeAsync(milliseconds);
  await flushPromises();
}

function hintButton(wrapper: Wrapper): DOMWrapper<Element> {
  return wrapper.find("[data-testid='button']");
}

function inPage(testId: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-testid='${testId}']`);
}

export {
  CURRENT_VERSION,
  NEW_FEATURE,
  OLD_FEATURE,
  PREVIOUS_VERSION,
  hintButton,
  inPage,
  mountCard,
  mountHint,
  updatedFeaturesStore,
  wait,
};
