// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";

// Local imports
import {
  CREATED_AT,
  CRS_MOCKS,
  type CRS_SELECTOR_STUB,
  changeProjectCrs,
  convertCrs,
  followProject,
  mockItem,
} from "@ogw_tests/unit/helpers/crs_dialog_mocks";
import { type DataItem, useDataStore } from "@ogw_front/stores/data";
import { LAMBERT, UTM } from "@ogw_tests/unit/helpers/crs";
import {
  RESPONSES,
  answerRequests,
  mockDataItems,
  stubRequests,
} from "@ogw_tests/unit/helpers/crs_dialog";
import { setupActivePinia, vuetify } from "@ogw_tests/utils";
import CrsDialog from "@ogw_front/components/CrsDialog.vue";
import { click } from "@ogw_tests/unit/helpers/dom";
import { useCrsStore } from "@ogw_front/stores/crs";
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

describe("crs dialog scope", () => {
  beforeEach(() => {
    setupActivePinia();
    localStorage.clear();
    storedItem = ref<DataItem>(mockItem);
    // The stored item of the dialog, shared by the suite
    vi.spyOn(useDataStore(), "refItem").mockImplementation(() => storedItem);
  });

  test("assigns this data only, then makes it follow the project", async () => {
    mockDataItems([]);
    useCrsStore().setProjectCrs(LAMBERT);
    const request = stubRequests(CRS_MOCKS, { crs: UTM, implausible: false });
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

    expect(request).toHaveBeenLastCalledWith(
      expect.objectContaining({ params: { id: "item-1", only_plausible: true, ...LAMBERT } }),
      expect.anything(),
    );
    // The project crs taken before the assign: the project may follow the data meanwhile
    expect(followProject).toHaveBeenCalledWith(
      [{ data_id: "item-1", name: "Points", crs: UTM }],
      LAMBERT,
    );

    wrapper.unmount();
  });

  test("assigns all data in the same crs state; only the plausible ones follow the project", async () => {
    const stored: DataItem = { ...mockItem, created_at: CREATED_AT };
    const wells: DataItem = { ...stored, data_id: "item-2", name: "Wells" };
    const georeferenced: DataItem = { ...stored, data_id: "item-3", name: "Map", crs: LAMBERT };
    mockDataItems([stored, wells, georeferenced]);
    const request = stubRequests(CRS_MOCKS, {
      crs: LAMBERT,
      implausible: false,
      linked: [{ id: "item-2", crs: LAMBERT, implausible: true }],
    });
    const wrapper = mount(CrsDialog, {
      global: { plugins: [vuetify] },
      props: { show: true, itemId: mockItem.data_id },
      attachTo: document.body,
    });
    await flushPromises();
    click('[data-testid="crsModeAssign"]');
    await flushPromises();
    click('[data-testid="crsScope-all"] input');
    click('[data-testid="crsSelectorStub"]');
    await flushPromises();
    click('[data-testid="crsAssignButton"]');
    await flushPromises();

    // Data already in another CRS is not in the same state
    expect(request).toHaveBeenLastCalledWith(
      expect.objectContaining({
        params: { id: "item-1", linked_ids: ["item-2"], only_plausible: true, ...LAMBERT },
      }),
      expect.anything(),
    );
    // The map is the only georeferenced data: the project is in its crs
    expect(followProject).toHaveBeenCalledWith(
      [{ data_id: "item-1", name: "Points", crs: LAMBERT }],
      LAMBERT,
    );

    const warnings = useFeedbackStore().feedbacks.filter((feedback) => feedback.type === "warning");

    expect(warnings.map((warning) => warning.description)).toStrictEqual([
      "Wells: these coordinates do not match EPSG:2154. Georeference the data?",
    ]);

    wrapper.unmount();
  });

  test("a data without crs is offered the crs fitting every data to assign", async () => {
    mockDataItems([mockItem, { ...mockItem, data_id: "item-2" }]);
    answerRequests(RESPONSES);
    const wrapper = mount(CrsDialog, {
      global: { plugins: [vuetify] },
      props: { show: true, itemId: mockItem.data_id },
      attachTo: document.body,
    });
    await flushPromises();
    const selector = wrapper.findComponent<typeof CRS_SELECTOR_STUB>({ name: "CrsSelector" });

    expect(selector.props("fittedDataIds")).toStrictEqual(["item-1"]);

    click('[data-testid="crsScope-all"] input');
    await flushPromises();

    expect(selector.props("fittedDataIds")).toStrictEqual(["item-1", "item-2"]);

    wrapper.unmount();
  });

  test("converts this data only", async () => {
    mockDataItems([]);
    stubRequests(CRS_MOCKS, {});
    convertCrs.mockReset().mockResolvedValue(undefined);
    const wrapper = mount(CrsDialog, {
      global: { plugins: [vuetify] },
      props: { show: true, itemId: mockItem.data_id },
      attachTo: document.body,
    });
    await flushPromises();
    click('[data-testid="crsModeConvert"]');
    await flushPromises();
    click('[data-testid="crsScope-one"] input');
    click('[data-testid="crsSelectorStub"]');
    await flushPromises();
    click('[data-testid="crsConvertButton"]');
    await flushPromises();

    expect(convertCrs).toHaveBeenCalledWith(mockItem, LAMBERT);
    expect(changeProjectCrs).not.toHaveBeenCalled();

    wrapper.unmount();
  });
});
