// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";

// Local imports
import { type DataItem, useDataStore } from "@ogw_front/stores/data";
import {
  EXPECTED_EVENT_COUNT,
  FIRST_EVENT_INDEX,
  changeProjectCrs,
  convertCrs,
  mockItem,
} from "@ogw_tests/unit/helpers/crs_dialog_mocks";
import { RESPONSES, UTM_RESPONSE, assignAnswered } from "@ogw_tests/unit/helpers/crs_dialog";
import { setupActivePinia, vuetify } from "@ogw_tests/utils";
import CrsDialog from "@ogw_front/components/CrsDialog.vue";
import { LAMBERT } from "@ogw_tests/unit/helpers/crs";
import { useBackStore } from "@ogw_front/stores/back";
import { useCrsShortlist } from "@ogw_front/composables/crs_shortlist";

vi.setConfig({ testTimeout: 10_000 });
// The dialog overlay reads the visual viewport, missing from happy-dom
vi.stubGlobal("visualViewport", new EventTarget());

vi.mock(import("@ogw_front/composables/crs") as Promise<unknown>, async () => {
  const { useCrsMock } = await import("@ogw_tests/unit/helpers/crs_dialog_mocks");
  return { useCrs: useCrsMock };
});
vi.mock(import("@ogw_front/components/GlassCard.vue") as Promise<unknown>, async () => {
  const { GLASS_CARD_STUB } = await import("@ogw_tests/unit/helpers/crs_dialog_mocks");
  return { default: GLASS_CARD_STUB };
});
vi.mock(import("@ogw_front/components/CrsSelector.vue") as Promise<unknown>, async () => {
  const { CRS_SELECTOR_STUB } = await import("@ogw_tests/unit/helpers/crs_dialog_mocks");
  return { default: CRS_SELECTOR_STUB };
});
vi.mock(import("@ogw_front/components/CrsList.vue") as Promise<unknown>, async () => {
  const { CRS_LIST_STUB } = await import("@ogw_tests/unit/helpers/crs_dialog_mocks");
  return { default: CRS_LIST_STUB };
});

// The dialog reads the data it edits live, by its id
let storedItem = ref<DataItem>(mockItem);

describe("crs dialog alignment", () => {
  beforeEach(() => {
    setupActivePinia();
    localStorage.clear();
    storedItem = ref<DataItem>(mockItem);
    // The stored item of the dialog, shared by the suite
    vi.spyOn(useDataStore(), "refItem").mockImplementation(() => storedItem);
  });

  test("converts a geographic data to the selected crs", async () => {
    vi.spyOn(useBackStore(), "request").mockImplementation(async (_request, callbacks) => {
      callbacks?.response_function?.(UTM_RESPONSE);
      await Promise.resolve();
      return UTM_RESPONSE;
    });
    convertCrs.mockReset().mockResolvedValue(undefined);
    changeProjectCrs.mockReset().mockResolvedValue(undefined);

    const wrapper = mount(CrsDialog, {
      global: { plugins: [vuetify] },
      props: { show: true, itemId: mockItem.data_id },
      attachTo: document.body,
    });
    await flushPromises();

    document.body
      .querySelector('[data-testid="crsModeConvert"]')
      ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await flushPromises();
    document.body
      .querySelector('[data-testid="crsSelectorStub"]')
      ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await flushPromises();
    document.body
      .querySelector('[data-testid="crsConvertButton"]')
      ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await flushPromises();

    // Converting is changing the project crs by default: every data follows
    expect(changeProjectCrs).toHaveBeenCalledWith(LAMBERT);
    expect(convertCrs).not.toHaveBeenCalled();
    expect(wrapper.emitted("converted")?.length).toBe(EXPECTED_EVENT_COUNT);
    expect(useCrsShortlist().recent.value).toStrictEqual([LAMBERT]);

    wrapper.unmount();
  });

  test("offers alignment for data without crs", async () => {
    vi.spyOn(useBackStore(), "request").mockImplementation(async ({ schema }, callbacks) => {
      const response = RESPONSES[schema.$id];
      callbacks?.response_function?.(response);
      await Promise.resolve();
      return response;
    });

    const wrapper = mount(CrsDialog, {
      global: { plugins: [vuetify] },
      props: { show: true, itemId: mockItem.data_id },
      attachTo: document.body,
    });
    await flushPromises();

    expect(document.body.querySelector('[data-testid="crsModeConvert"]')).toBeNull();

    document.body
      .querySelector('[data-testid="crsModeAlign"]')
      ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await flushPromises();

    expect(document.body.querySelector('[data-testid="crsStartAlignButton"]')).not.toBeNull();

    wrapper.unmount();
  });

  test("offers re-alignment for georeferenced data", async () => {
    vi.spyOn(useBackStore(), "request").mockImplementation(async (_request, callbacks) => {
      callbacks?.response_function?.(UTM_RESPONSE);
      await Promise.resolve();
      return UTM_RESPONSE;
    });

    const wrapper = mount(CrsDialog, {
      global: { plugins: [vuetify] },
      props: { show: true, itemId: mockItem.data_id },
      attachTo: document.body,
    });
    await flushPromises();

    expect(document.body.querySelector('[data-testid="crsModeAlign"]')?.textContent).toContain(
      "Georeference",
    );

    wrapper.unmount();
  });

  test("offers to align when the assigned crs does not match the coordinates", async () => {
    const warnings = await assignAnswered(mockItem.data_id, true);

    expect(warnings).toHaveLength(EXPECTED_EVENT_COUNT);
    expect(warnings[FIRST_EVENT_INDEX]?.description).toBe(
      "These coordinates do not match EPSG:2154. Georeference the data?",
    );
    expect(warnings[FIRST_EVENT_INDEX]?.action?.label).toBe("Georeference");
  });

  test("does not warn when the assigned crs matches the coordinates", async () => {
    const warnings = await assignAnswered(mockItem.data_id, false);

    expect(warnings).toStrictEqual([]);
  });
});
