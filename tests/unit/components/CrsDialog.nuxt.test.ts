// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";

// Local imports
import {
  CRS_MOCKS,
  EXPECTED_EVENT_COUNT,
  EXPECTED_REQUEST_COUNT,
  FIRST_EVENT_INDEX,
  mockItem,
} from "@ogw_tests/unit/helpers/crs_dialog_mocks";
import { type DataItem, useDataStore } from "@ogw_front/stores/data";
import { RESPONSES, stubRequests } from "@ogw_tests/unit/helpers/crs_dialog";
import { setupActivePinia, vuetify } from "@ogw_tests/utils";
import CrsDialog from "@ogw_front/components/CrsDialog.vue";
import { LAMBERT } from "@ogw_tests/unit/helpers/crs";
import { useBackStore } from "@ogw_front/stores/back";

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

function exists(testId: string): boolean {
  return document.body.querySelector(`[data-testid="${testId}"]`) !== null;
}

// The dialog reads the data it edits live, by its id
let storedItem = ref<DataItem>(mockItem);

describe("crs dialog component", () => {
  beforeEach(() => {
    setupActivePinia();
    localStorage.clear();
    storedItem = ref<DataItem>(mockItem);
    // The stored item of the dialog, shared by the suite
    vi.spyOn(useDataStore(), "refItem").mockImplementation(() => storedItem);
  });

  // The live query starts with an empty placeholder: no crs list is asked for an unknown type
  test("waits for the stored item before showing the crs list", async () => {
    stubRequests(CRS_MOCKS, {});
    // oxlint-disable-next-line no-unsafe-type-assertion -- the placeholder of the data store
    storedItem.value = {} as DataItem;
    const wrapper = mount(CrsDialog, {
      global: { plugins: [vuetify] },
      props: { show: true, itemId: mockItem.data_id },
      attachTo: document.body,
    });
    await flushPromises();

    expect(document.body.querySelector('[data-testid="crsSelectorStub"]')).toBeNull();

    storedItem.value = mockItem;
    await flushPromises();

    expect(document.body.querySelector('[data-testid="crsSelectorStub"]')).not.toBeNull();

    wrapper.unmount();
  });

  test("assigns the selected crs", async () => {
    vi.spyOn(useDataStore(), "updateItem").mockResolvedValue(undefined);
    const request = vi
      .spyOn(useBackStore(), "request")
      .mockImplementation(async ({ schema }, callbacks) => {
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

    const assignButton = document.body.querySelector<HTMLButtonElement>(
      '[data-testid="crsAssignButton"]',
    );

    expect(assignButton?.disabled).toBe(true);

    document.body
      .querySelector('[data-testid="crsSelectorStub"]')
      ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await flushPromises();
    assignButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await flushPromises();

    expect(request).toHaveBeenLastCalledWith(
      expect.objectContaining({ params: { id: "item-1", ...LAMBERT } }),
      expect.anything(),
    );
    expect(wrapper.emitted("assigned")?.length).toBe(EXPECTED_EVENT_COUNT);
    expect(wrapper.emitted("update:show")?.[FIRST_EVENT_INDEX]).toStrictEqual([false]);

    wrapper.unmount();
  });

  test("ignores further clicks while assigning", async () => {
    const request = vi
      .spyOn(useBackStore(), "request")
      .mockImplementationOnce(async (_request, callbacks) => {
        callbacks?.response_function?.({ crs_name: "points" });
        await Promise.resolve();
        return { crs_name: "points" };
      })
      // The assign save is still running when the user clicks again
      .mockReturnValueOnce(Promise.withResolvers<never>().promise);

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

    const assignButton = document.body.querySelector<HTMLButtonElement>(
      '[data-testid="crsAssignButton"]',
    );
    assignButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await flushPromises();
    assignButton?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await flushPromises();

    expect(request).toHaveBeenCalledTimes(EXPECTED_REQUEST_COUNT);
    expect(assignButton?.disabled).toBe(true);

    wrapper.unmount();
  });

  // A data with 1D CRSs only has no CRS to change: only its CRS list is offered
  test.each([
    ["Well", 1, false],
    ["Well", 3, true],
    ["BRep", 3, true],
  ] as const)("%s in %iD modes and crs list", async (geodeObjectType, dimension, withModes) => {
    stubRequests(CRS_MOCKS, {});
    storedItem.value = {
      ...mockItem,
      geode_object_type: geodeObjectType,
      default_crs: { name: "points", dimension },
    };
    const wrapper = mount(CrsDialog, {
      global: { plugins: [vuetify] },
      props: { show: true, itemId: mockItem.data_id },
      attachTo: document.body,
    });
    await flushPromises();

    for (const testId of ["crsModeAssign", "crsModeConvert", "crsModeAlign"]) {
      expect(exists(testId)).toBe(withModes);
    }

    expect(exists("crsNotGeoreferenceableHint")).toBe(!withModes);
    expect(exists("crsList")).toBe(true);

    wrapper.unmount();
  });

  test("offers no mode while the current crs loads", async () => {
    vi.spyOn(useBackStore(), "request").mockReturnValue(Promise.withResolvers<never>().promise);

    const wrapper = mount(CrsDialog, {
      global: { plugins: [vuetify] },
      props: { show: true, itemId: mockItem.data_id },
      attachTo: document.body,
    });
    await flushPromises();

    // The mode depends on the current crs: neither is offered before it is known
    expect(document.body.querySelector('[data-testid="crsModeAlign"]')).toBeNull();
    expect(document.body.querySelector('[data-testid="crsModeConvert"]')).toBeNull();

    wrapper.unmount();
  });
});
