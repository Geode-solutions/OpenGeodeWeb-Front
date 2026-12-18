// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";

// Local imports
import { type DataItem, useDataStore } from "@ogw_front/stores/data";
import { RESPONSES, UTM_RESPONSE } from "@ogw_tests/unit/helpers/crs_dialog";
import { setupActivePinia, vuetify } from "@ogw_tests/utils";
import CrsDialog from "@ogw_front/components/CrsDialog.vue";
import { LAMBERT } from "@ogw_tests/unit/helpers/crs";
import { click } from "@ogw_tests/unit/helpers/dom";
import { mockItem } from "@ogw_tests/unit/helpers/crs_dialog_mocks";
import { useBackStore } from "@ogw_front/stores/back";
import { useCrsShortlist } from "@ogw_front/composables/crs_shortlist";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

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

describe("crs dialog stored crs", () => {
  beforeEach(() => {
    setupActivePinia();
    localStorage.clear();
    storedItem = ref<DataItem>(mockItem);
    // The stored item of the dialog, shared by the suite
    vi.spyOn(useDataStore(), "refItem").mockImplementation(() => storedItem);
  });

  test("warns when the data cannot hold a crs", async () => {
    const responses: Record<string, unknown> = {
      ...RESPONSES,
      "opengeodeweb_back/crs/assign_geographic": { unsupported: true },
    };
    vi.spyOn(useBackStore(), "request").mockImplementation(async ({ schema }, callbacks) => {
      callbacks?.response_function?.(responses[schema.$id]);
      await Promise.resolve();
      return responses[schema.$id];
    });
    const wrapper = mount(CrsDialog, {
      global: { plugins: [vuetify] },
      props: { show: true, itemId: mockItem.data_id },
      attachTo: document.body,
    });
    await flushPromises();
    document.body
      .querySelector('[data-testid="crsSelectorStub"]')
      ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await flushPromises();
    document.body
      .querySelector('[data-testid="crsAssignButton"]')
      ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await flushPromises();
    const warnings = useFeedbackStore().feedbacks.filter(({ type }) => type === "warning");

    expect(warnings.map(({ description }) => description)).toStrictEqual([
      `${mockItem.name} cannot hold a CRS`,
    ]);
    expect(wrapper.emitted("assigned")).toBeUndefined();
    expect(wrapper.emitted("update:show")).toStrictEqual([[false]]);

    wrapper.unmount();
  });

  test("refreshes the stored crs from the file", async () => {
    vi.spyOn(useBackStore(), "request").mockImplementation(async (_request, callbacks) => {
      callbacks?.response_function?.(UTM_RESPONSE);
      await Promise.resolve();
      return UTM_RESPONSE;
    });
    const updateItem = vi.spyOn(useDataStore(), "updateItem").mockResolvedValue(undefined);

    const wrapper = mount(CrsDialog, {
      global: { plugins: [vuetify] },
      props: { show: true, itemId: mockItem.data_id },
      attachTo: document.body,
    });
    await flushPromises();

    expect(updateItem).toHaveBeenCalledWith("item-1", { crs: UTM_RESPONSE.crs_info });

    wrapper.unmount();
  });

  test("does not rewrite a stored crs that did not change", async () => {
    vi.spyOn(useBackStore(), "request").mockImplementation(async (_request, callbacks) => {
      callbacks?.response_function?.(UTM_RESPONSE);
      await Promise.resolve();
      return UTM_RESPONSE;
    });
    const updateItem = vi.spyOn(useDataStore(), "updateItem").mockResolvedValue(undefined);
    storedItem.value = { ...mockItem, crs: UTM_RESPONSE.crs_info };

    const wrapper = mount(CrsDialog, {
      global: { plugins: [vuetify] },
      props: { show: true, itemId: mockItem.data_id },
      attachTo: document.body,
    });
    await flushPromises();

    expect(updateItem).not.toHaveBeenCalled();

    wrapper.unmount();
  });

  test("stores the assigned crs", async () => {
    vi.spyOn(useBackStore(), "request").mockImplementation(async ({ schema }, callbacks) => {
      const response = RESPONSES[schema.$id];
      callbacks?.response_function?.(response);
      await Promise.resolve();
      return response;
    });
    const updateItem = vi.spyOn(useDataStore(), "updateItem").mockResolvedValue(undefined);

    const wrapper = mount(CrsDialog, {
      global: { plugins: [vuetify] },
      props: { show: true, itemId: mockItem.data_id },
      attachTo: document.body,
    });
    await flushPromises();
    document.body
      .querySelector('[data-testid="crsSelectorStub"]')
      ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await flushPromises();
    document.body
      .querySelector('[data-testid="crsAssignButton"]')
      ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await flushPromises();

    expect(updateItem).toHaveBeenLastCalledWith("item-1", { crs: LAMBERT });
    // Offered again as a recent CRS in the next CRS selectors
    expect(useCrsShortlist().recent.value).toStrictEqual([LAMBERT]);

    wrapper.unmount();
  });

  test("records the assigned crs, not one selected while assigning", async () => {
    vi.spyOn(useDataStore(), "updateItem").mockResolvedValue(undefined);
    vi.spyOn(useBackStore(), "request").mockImplementation(async ({ schema }, callbacks) => {
      const response = RESPONSES[schema.$id];
      // The user picks another CRS before the answer comes back (the one of the assign request counts)
      click('[data-testid="crsSelectorOtherStub"]');
      await flushPromises();
      await callbacks?.response_function?.(response);
      return response;
    });
    const wrapper = mount(CrsDialog, {
      global: { plugins: [vuetify] },
      props: { show: true, itemId: mockItem.data_id },
      attachTo: document.body,
    });
    await flushPromises();
    click('[data-testid="crsSelectorStub"]');
    await flushPromises();
    click('[data-testid="crsAssignButton"]');
    await flushPromises();

    expect(useCrsShortlist().recent.value).toStrictEqual([LAMBERT]);

    wrapper.unmount();
  });
});
