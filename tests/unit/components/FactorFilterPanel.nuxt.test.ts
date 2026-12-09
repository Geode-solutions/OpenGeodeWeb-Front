// Node imports

// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import {
  DEFAULT_VALUE,
  NEUTRAL_VALUE,
  mockSetFactor,
  mountOpenedPanel,
} from "@ogw_tests/unit/helpers/factor_filter_panel";
import { settle } from "@ogw_tests/unit/helpers/timers";

const DATA_ID = "12345678901234567890123456789012";
const DEBOUNCE_WAIT = 300;
const TIMEOUT = 5000;

vi.mock(import("@ogw_front/stores/data") as Promise<unknown>, () => ({
  useDataStore: (): { registeredItems: { data_id: string; name: string }[] } => ({
    registeredItems: [{ data_id: DATA_ID, name: "model" }],
  }),
}));
vi.mock(import("@ogw_front/stores/hybrid_viewer") as Promise<unknown>, () => ({
  useHybridViewerStore: (): { hybridDb: Record<string, never> } => ({ hybridDb: {} }),
}));

describe("factor filter panel", () => {
  test(
    "applies the default factor once when opened",
    async () => {
      const setFactor = mockSetFactor();
      await mountOpenedPanel(setFactor);
      await settle(DEBOUNCE_WAIT);

      expect(setFactor.mock.calls).toStrictEqual([[[DATA_ID], DEFAULT_VALUE]]);
    },
    TIMEOUT,
  );

  test(
    "remove sends a single request with the neutral factor",
    async () => {
      const setFactor = mockSetFactor();
      const wrapper = await mountOpenedPanel(setFactor);
      await settle(DEBOUNCE_WAIT);
      setFactor.mockClear();
      await wrapper.find('[data-testid="removeExplodeButton"]').trigger("click");
      await settle(DEBOUNCE_WAIT);

      expect(setFactor.mock.calls).toStrictEqual([[[DATA_ID], NEUTRAL_VALUE]]);
    },
    TIMEOUT,
  );

  test(
    "reset sends a single request with the default factor",
    async () => {
      const setFactor = mockSetFactor();
      const wrapper = await mountOpenedPanel(setFactor);
      await settle(DEBOUNCE_WAIT);
      await wrapper.find('[data-testid="removeExplodeButton"]').trigger("click");
      await settle(DEBOUNCE_WAIT);
      setFactor.mockClear();
      await wrapper.find('[data-testid="resetExplodeButton"]').trigger("click");
      await settle(DEBOUNCE_WAIT);

      expect(setFactor.mock.calls).toStrictEqual([[[DATA_ID], DEFAULT_VALUE]]);
    },
    TIMEOUT,
  );
});
