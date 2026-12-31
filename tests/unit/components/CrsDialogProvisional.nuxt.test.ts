// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";

// Local imports
import { type DataItem, useDataStore } from "@ogw_front/stores/data";
import { RESPONSES, answerRequests } from "@ogw_tests/unit/helpers/crs_dialog";
import { setupActivePinia, vuetify } from "@ogw_tests/utils";
import CrsDialog from "@ogw_front/components/CrsDialog.vue";
import { LAMBERT } from "@ogw_tests/unit/helpers/crs";
import { chosenArea } from "@ogw_tests/unit/helpers/chosen_area";
import { click } from "@ogw_tests/unit/helpers/dom";
import { mockItem } from "@ogw_tests/unit/helpers/crs_dialog_mocks";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { useCrsStore } from "@ogw_front/stores/crs";

vi.setConfig({ testTimeout: 10_000 });
// The dialog overlay reads the visual viewport, missing from happy-dom
vi.stubGlobal("visualViewport", new EventTarget());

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

const { active, assign_geographic } = back_schemas.opengeodeweb_back.crs;

describe("crs dialog with the automatic crs of a chosen area", () => {
  beforeEach(() => {
    setupActivePinia();
    localStorage.clear();
  });

  test("the crs assigned to the only data becomes the one of the project", async () => {
    const storedItem = ref<DataItem>(mockItem);
    vi.spyOn(useDataStore(), "refItem").mockReturnValue(storedItem);
    setDataItems([mockItem]);
    // The project follows the data once it is stored
    vi.spyOn(useDataStore(), "updateItem").mockImplementation(async (_dataId, changes) => {
      setDataItems([{ ...mockItem, ...changes }]);
      await nextTick();
    });
    useCrsStore().setChosenArea(chosenArea());
    const request = answerRequests(RESPONSES);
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

    expect(request.mock.calls.map(([{ schema }]) => schema)).toStrictEqual([
      active,
      assign_geographic,
    ]);
    expect(useCrsStore().projectCrs).toStrictEqual(LAMBERT);

    wrapper.unmount();
  });
});
