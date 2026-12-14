// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  DEFAULT_VALUE,
  NEUTRAL_VALUE,
  createFilter,
  mockApplyFactor,
  mountOpenedPanel,
} from "@ogw_tests/unit/helpers/factor_filter_panel";
import { VSelect } from "vuetify/components";
import { settle } from "@ogw_tests/unit/helpers/settle";
import { useViewersStore } from "@ogw_front/stores/viewers";

const DATA_ID = "12345678901234567890123456789012";
const OTHER_VIEWER_DATA_ID = "99999999999999999999999999999999";
const DEBOUNCE_WAIT = 300;
const TIMEOUT = 5000;

vi.mock(import("@ogw_front/stores/data") as Promise<unknown>, () => ({
  useDataStore: (): { registeredItems: { data_id: string; name: string }[] } => ({
    registeredItems: [
      { data_id: DATA_ID, name: "model" },
      { data_id: OTHER_VIEWER_DATA_ID, name: "other" },
    ],
  }),
}));
vi.mock(import("@ogw_front/stores/hybrid_viewer") as Promise<unknown>, () => ({
  useHybridViewerStore: (): { hybridDb: Record<string, never> } => ({ hybridDb: {} }),
}));

describe("factor filter panel", () => {
  beforeEach(() => {
    // The panel is in viewer_1, which does not show the other data
    useViewersStore().contents = { viewer_1: [DATA_ID], viewer_2: [OTHER_VIEWER_DATA_ID] };
  });

  test(
    "applies the factor once when opened",
    async () => {
      const filter = createFilter();
      const applyFactor = mockApplyFactor(filter);
      await mountOpenedPanel(applyFactor, filter);
      await settle(DEBOUNCE_WAIT);

      expect(applyFactor.mock.calls).toStrictEqual([[]]);
    },
    TIMEOUT,
  );

  test(
    "remove applies the neutral factor",
    async () => {
      const filter = createFilter();
      const applyFactor = mockApplyFactor(filter);
      const wrapper = await mountOpenedPanel(applyFactor, filter);
      await settle(DEBOUNCE_WAIT);
      applyFactor.mockClear();
      await wrapper.find('[data-testid="removeExplodeButton"]').trigger("click");
      await settle(DEBOUNCE_WAIT);

      expect(filter.factor).toBe(NEUTRAL_VALUE);
      expect(applyFactor.mock.calls).toStrictEqual([[]]);
    },
    TIMEOUT,
  );

  test(
    "reset applies the default factor",
    async () => {
      const filter = createFilter();
      const applyFactor = mockApplyFactor(filter);
      const wrapper = await mountOpenedPanel(applyFactor, filter);
      await settle(DEBOUNCE_WAIT);
      await wrapper.find('[data-testid="removeExplodeButton"]').trigger("click");
      await settle(DEBOUNCE_WAIT);
      applyFactor.mockClear();
      await wrapper.find('[data-testid="resetExplodeButton"]').trigger("click");
      await settle(DEBOUNCE_WAIT);

      expect(filter.factor).toBe(DEFAULT_VALUE);
      expect(applyFactor.mock.calls).toStrictEqual([[]]);
    },
    TIMEOUT,
  );

  test(
    "does not keep a selected data that left the viewer",
    async () => {
      const filter = createFilter();
      const wrapper = await mountOpenedPanel(mockApplyFactor(filter), filter);
      await settle(DEBOUNCE_WAIT);
      await wrapper.find('[data-testid="explodeTargetAllVisibleSwitch"] input').setValue(false);
      await wrapper.findComponent(VSelect).setValue([DATA_ID]);
      await settle(DEBOUNCE_WAIT);
      useViewersStore().contents = { viewer_1: [OTHER_VIEWER_DATA_ID] };
      await settle(DEBOUNCE_WAIT);

      expect(filter.selectedDatasetIds).not.toContain(DATA_ID);
    },
    TIMEOUT,
  );
});
