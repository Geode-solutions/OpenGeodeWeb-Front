// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";

// Local imports
import { setupActivePinia, vuetify } from "@ogw_tests/utils";
import type CrsSelector from "@ogw_front/components/CrsSelector.vue";
import type GlassCard from "@ogw_front/components/GlassCard.vue";
import ProjectCrsDialog from "@ogw_front/components/ProjectCrsDialog.vue";
import { clickTestId } from "@ogw_tests/unit/helpers/dom";
import { setBasemapOption } from "@ogw_tests/unit/helpers/basemap_option";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import type { useCrs } from "@ogw_front/composables/crs";
import { useCrsShortlist } from "@ogw_front/composables/crs_shortlist";
import { useCrsStore } from "@ogw_front/stores/crs";
import type { useProjectCrs } from "@ogw_front/composables/project_crs";

vi.setConfig({ testTimeout: 10_000 });
// The dialog overlay reads the visual viewport, missing from happy-dom
vi.stubGlobal("visualViewport", new EventTarget());

// Hoisted with vi.mock, so the GlassCard stub renders the content only
const { GLASS_CARD_STUB } = vi.hoisted(() => ({
  GLASS_CARD_STUB: {
    name: "GlassCard",
    template: "<div class='glass-card-stub'><slot /></div>",
  },
}));

// Hoisted with vi.mock, so the CrsSelector stub can emit UTM
const { UTM, CRS_SELECTOR_STUB } = vi.hoisted(() => {
  const utm = { authority: "EPSG", code: "32631", name: "WGS 84 / UTM zone 31N" };
  return {
    UTM: utm,
    CRS_SELECTOR_STUB: {
      name: "CrsSelector",
      emits: ["update:modelValue"],
      data: (): { crs: typeof utm } => ({ crs: utm }),
      template:
        "<button data-testid='crsSelectorStub' @click=\"$emit('update:modelValue', crs)\" />",
    },
  };
});
// Hoisted with vi.mock, so the useCrs and useProjectCrs mocks can be checked by the tests
const { adoptProjectCrs, changeProjectCrs } = vi.hoisted(() => ({
  adoptProjectCrs: vi.fn<(crs: unknown) => Promise<void>>(),
  changeProjectCrs: vi.fn<(crs: unknown) => Promise<boolean>>(),
}));

vi.mock(import("@ogw_front/composables/crs"), () => ({
  // oxlint-disable-next-line no-unsafe-type-assertion -- mock covers only the calls this suite makes
  useCrs: (() => ({ changeProjectCrs })) as unknown as typeof useCrs,
}));

vi.mock(import("@ogw_front/composables/project_crs"), () => ({
  // oxlint-disable-next-line no-unsafe-type-assertion -- mock covers only the calls this suite makes
  useProjectCrs: (() => ({ adoptProjectCrs })) as unknown as typeof useProjectCrs,
}));

vi.mock(import("@ogw_front/components/GlassCard.vue"), () => ({
  // oxlint-disable-next-line no-unsafe-type-assertion -- stub only implements the subset of the component this suite touches
  default: GLASS_CARD_STUB as unknown as typeof GlassCard,
}));

vi.mock(import("@ogw_front/components/CrsSelector.vue"), () => ({
  // oxlint-disable-next-line no-unsafe-type-assertion -- stub only implements the subset of the component this suite touches
  default: CRS_SELECTOR_STUB as unknown as typeof CrsSelector,
}));

const LAMBERT = { authority: "EPSG", code: "2154", name: "RGF93 v1 / Lambert-93" };

describe("project crs dialog", () => {
  beforeEach(() => {
    setupActivePinia();
    setBasemapOption(false);
    setDataItems([]);
    localStorage.clear();
    changeProjectCrs.mockReset().mockResolvedValue(true);
    adoptProjectCrs.mockReset().mockResolvedValue(undefined);
    useCrsStore().setProjectCrs(LAMBERT);
  });

  test("shows the project crs and no mode", async () => {
    const wrapper = mount(ProjectCrsDialog, {
      global: { plugins: [vuetify] },
      props: { show: true },
      attachTo: document.body,
    });
    await flushPromises();

    expect(document.body.textContent).toContain("Project CRS");
    expect(document.body.querySelector('[data-testid="projectCrsCurrent"]')?.textContent).toContain(
      "EPSG:2154",
    );
    expect(document.body.querySelector('[data-testid="crsModeAssign"]')).toBeNull();

    wrapper.unmount();
  });

  test("changes the project crs with every data", async () => {
    const wrapper = mount(ProjectCrsDialog, {
      global: { plugins: [vuetify] },
      props: { show: true },
      attachTo: document.body,
    });
    await flushPromises();
    clickTestId("crsSelectorStub");
    await flushPromises();
    clickTestId("projectCrsApply");
    await flushPromises();

    // The composable reads the data itself
    expect(changeProjectCrs).toHaveBeenCalledWith(UTM);
    // Then the data without CRS take it
    expect(adoptProjectCrs).toHaveBeenCalledWith(UTM);
    expect(wrapper.emitted("changed")).toHaveLength(1);
    // Offered again as a recent CRS in the next CRS selectors
    expect(useCrsShortlist().recent.value).toStrictEqual([UTM]);
    expect(wrapper.emitted("update:show")).toStrictEqual([[false]]);

    wrapper.unmount();
  });

  test("abandons a crs overtaken by a newer choice", async () => {
    changeProjectCrs.mockResolvedValueOnce(false);
    const wrapper = mount(ProjectCrsDialog, {
      global: { plugins: [vuetify] },
      props: { show: true },
      attachTo: document.body,
    });
    await flushPromises();
    clickTestId("crsSelectorStub");
    await flushPromises();
    clickTestId("projectCrsApply");
    await flushPromises();

    expect(changeProjectCrs).toHaveBeenCalledWith(UTM);
    expect(adoptProjectCrs).not.toHaveBeenCalled();
    expect(wrapper.emitted("changed")).toBeUndefined();
    expect(useCrsShortlist().recent.value).toStrictEqual([]);

    wrapper.unmount();
  });

  test("stays open when the change fails", async () => {
    changeProjectCrs.mockRejectedValueOnce(new Error("Coordinates cannot be converted"));
    const wrapper = mount(ProjectCrsDialog, {
      global: { plugins: [vuetify] },
      props: { show: true },
      attachTo: document.body,
    });
    await flushPromises();
    clickTestId("crsSelectorStub");
    await flushPromises();
    clickTestId("projectCrsApply");
    await flushPromises();

    expect(adoptProjectCrs).not.toHaveBeenCalled();
    expect(wrapper.emitted("update:show")).toBeUndefined();
    expect(wrapper.emitted("changed")).toBeUndefined();
    expect(useCrsShortlist().recent.value).toStrictEqual([]);

    wrapper.unmount();
  });

  test("gives way to the globe", async () => {
    setBasemapOption(true);
    const wrapper = mount(ProjectCrsDialog, {
      global: { plugins: [vuetify] },
      props: { show: true },
      attachTo: document.body,
    });
    await flushPromises();
    clickTestId("chooseOnGlobe");
    await flushPromises();

    expect(wrapper.emitted("update:show")).toStrictEqual([[false]]);
    expect(useCrsStore().locationRequest).toBe(true);

    wrapper.unmount();
  });

  test.each([
    { reason: "without the basemap", basemap: false, items: [] },
    { reason: "once a data has a crs", basemap: true, items: [{ crs: LAMBERT }] },
  ])("does not offer the globe $reason", async ({ basemap, items }) => {
    setBasemapOption(basemap);
    setDataItems(items);
    const wrapper = mount(ProjectCrsDialog, {
      global: { plugins: [vuetify] },
      props: { show: true },
      attachTo: document.body,
    });
    await flushPromises();

    expect(document.body.querySelector('[data-testid="projectCrsApply"]')).not.toBeNull();
    expect(document.body.querySelector('[data-testid="chooseOnGlobe"]')).toBeNull();

    wrapper.unmount();
  });
});
