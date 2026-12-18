// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";

// Local imports
import { CRS_MOCKS, mockItem } from "@ogw_tests/unit/helpers/crs_dialog_mocks";
import { type DataItem, useDataStore } from "@ogw_front/stores/data";
import { mockDataItems, scopeValue, stubRequests } from "@ogw_tests/unit/helpers/crs_dialog";
import { setupActivePinia, vuetify } from "@ogw_tests/utils";
import CrsDialog from "@ogw_front/components/CrsDialog.vue";
import { LAMBERT } from "@ogw_tests/unit/helpers/crs";
import { click } from "@ogw_tests/unit/helpers/dom";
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

describe("crs dialog crs mismatch", () => {
  beforeEach(() => {
    setupActivePinia();
    localStorage.clear();
    storedItem = ref<DataItem>(mockItem);
    // The stored item of the dialog, shared by the suite
    vi.spyOn(useDataStore(), "refItem").mockImplementation(() => storedItem);
  });

  test("a georeferenced data opens on convert; the scope follows the mode", async () => {
    mockDataItems([]);
    stubRequests(CRS_MOCKS, {});
    const wrapper = mount(CrsDialog, {
      global: { plugins: [vuetify] },
      props: { show: true, itemId: mockItem.data_id },
      attachTo: document.body,
    });
    await flushPromises();

    // Changing the crs of a georeferenced data is reprojecting it
    expect(document.body.querySelector('[data-testid="crsConvertButton"]')).not.toBeNull();
    expect(scopeValue()).toBe("all");

    click('[data-testid="crsModeAssign"]');
    await flushPromises();

    expect(scopeValue()).toBe("one");

    click('[data-testid="crsModeConvert"]');
    await flushPromises();

    expect(scopeValue()).toBe("all");

    wrapper.unmount();
  });

  test("assigning a crs that does not fit a georeferenced data asks first", async () => {
    mockDataItems([]);
    const request = stubRequests(CRS_MOCKS, { implausible: true });
    const wrapper = mount(CrsDialog, {
      global: { plugins: [vuetify] },
      props: { show: true, itemId: mockItem.data_id },
      attachTo: document.body,
    });
    await flushPromises();
    click('[data-testid="crsModeAssign"]');
    click('[data-testid="crsSelectorStub"]');
    await flushPromises();
    click('[data-testid="crsAssignButton"]');
    await flushPromises();

    // Checked first: nothing is relabeled, the dialog stays open
    expect(request).toHaveBeenLastCalledWith(
      expect.objectContaining({ params: { id: "item-1", only_plausible: true, ...LAMBERT } }),
      expect.anything(),
    );
    expect(wrapper.emitted("update:show")).toBeUndefined();
    expect(document.body.querySelector('[data-testid="crsAssignMismatch"]')?.textContent).toContain(
      "These coordinates do not fit EPSG:2154. Did you mean Convert?",
    );
    // Not used yet: the user may convert instead
    expect(useCrsShortlist().recent.value).toStrictEqual([]);

    click('[data-testid="crsAssignAnyway"]');
    await flushPromises();

    expect(request).toHaveBeenLastCalledWith(
      expect.objectContaining({ params: { id: "item-1", ...LAMBERT } }),
      expect.anything(),
    );

    wrapper.unmount();
  });

  test("the mismatch offers to convert instead", async () => {
    mockDataItems([]);
    stubRequests(CRS_MOCKS, { implausible: true });
    const wrapper = mount(CrsDialog, {
      global: { plugins: [vuetify] },
      props: { show: true, itemId: mockItem.data_id },
      attachTo: document.body,
    });
    await flushPromises();
    click('[data-testid="crsModeAssign"]');
    click('[data-testid="crsSelectorStub"]');
    await flushPromises();
    click('[data-testid="crsAssignButton"]');
    await flushPromises();
    click('[data-testid="crsConvertInstead"]');
    await flushPromises();

    expect(document.body.querySelector('[data-testid="crsConvertButton"]')).not.toBeNull();
    expect(document.body.querySelector('[data-testid="crsAssignMismatch"]')).toBeNull();

    wrapper.unmount();
  });
});
