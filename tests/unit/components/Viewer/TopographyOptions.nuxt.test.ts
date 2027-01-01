// Third party imports
import { type VueWrapper, flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, test, vi } from "vitest";
import type { Component } from "vue";
import { VSlider } from "vuetify/components";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import { VIEWER, createTopographyMocks } from "@ogw_tests/unit/helpers/topography_mocks";
import { mockAs, type setupActivePinia, vuetify } from "@ogw_tests/utils";
import { setupTopography, showTopography } from "@ogw_tests/unit/helpers/topography_store";
import OpacityOptions from "@ogw_front/components/Viewer/Topography/OpacityOptions.vue";
import ProvidersOptions from "@ogw_front/components/Viewer/Topography/ProvidersOptions.vue";
import ResolutionOptions from "@ogw_front/components/Viewer/Topography/ResolutionOptions.vue";
import { useTopographyStore } from "@ogw_front/stores/topography";

vi.setConfig({ testTimeout: 10_000 });

const OTHER_SIDE = 1024;
const HALF_PERCENT = 50;
const PERCENT = 100;
// The circular item only shows its options once opened: the stub always shows them
const MENU_ITEM_STUB = { template: "<div><slot name='options' /></div>" };

async function mountOptions(
  component: Component,
  pinia: ReturnType<typeof setupActivePinia>,
): Promise<VueWrapper> {
  const wrapper = await mountSuspended(component, {
    props: { viewerId: VIEWER, dataId: "online:topography", index: 0 },
    global: { plugins: [vuetify, pinia], stubs: { ViewerContextMenuItem: MENU_ITEM_STUB } },
  });
  await flushPromises();
  return wrapper;
}

describe("topography menu", () => {
  let mocks = createTopographyMocks();
  let pinia = mockAs<ReturnType<typeof setupActivePinia>>(undefined);

  beforeEach(async () => {
    mocks = createTopographyMocks();
    pinia = await setupTopography(mocks);
  });

  test("the resolution of a hidden topography downloads nothing", async () => {
    const wrapper = await mountOptions(ResolutionOptions, pinia);
    await wrapper.get(`[data-testid="topographyResolution${OTHER_SIDE}"] input`).setValue();

    expect(useTopographyStore().maxSide).toBe(OTHER_SIDE);
    expect(mocks.topographyRequest).not.toHaveBeenCalled();
  });

  test("the opacity is chosen in percent, without any download", async () => {
    const wrapper = await mountOptions(OpacityOptions, pinia);
    wrapper.getComponent(VSlider).vm.$emit("update:modelValue", HALF_PERCENT);
    await flushPromises();

    expect(useTopographyStore().opacity).toBe(HALF_PERCENT / PERCENT);
    expect(wrapper.text()).toContain("50%");
    expect(mocks.topographyRequest).not.toHaveBeenCalled();
  });

  test("lists the providers of the area, with their country and licence", async () => {
    const wrapper = await mountOptions(ProvidersOptions, pinia);

    expect(wrapper.findAll('[data-testid="topographyProvider"]')).toHaveLength(1);
    expect(wrapper.text()).toContain("IGN");
    expect(wrapper.text()).toContain("France");
    expect(wrapper.text()).toContain("Licence Ouverte 2.0");
    expect(mocks.topographyRequest).not.toHaveBeenCalled();
  });

  test("a failed request does not say that no provider covers the area", async () => {
    mocks.providersRequest.mockRejectedValueOnce(new Error("500"));
    const wrapper = await mountOptions(ProvidersOptions, pinia);

    expect(wrapper.text()).not.toContain("No provider covers");
    expect(wrapper.text()).toContain("could not be listed");
  });

  test("the resolution of a shown topography downloads it again", async () => {
    const topographyStore = await showTopography();
    const wrapper = await mountOptions(ResolutionOptions, pinia);
    await wrapper.get(`[data-testid="topographyResolution${OTHER_SIDE}"] input`).setValue();
    await vi.waitFor(() => {
      expect(topographyStore.layerId).toBe("surface-2");
    });

    expect(mocks.topographyRequest).toHaveBeenLastCalledWith(
      expect.objectContaining({ max_side: OTHER_SIDE }),
    );
  });
});
