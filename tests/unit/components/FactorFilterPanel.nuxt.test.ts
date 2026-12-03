// Third party imports
import { type Mock, beforeEach, describe, expect, test, vi } from "vitest";
import { type VueWrapper, flushPromises } from "@vue/test-utils";

// Local imports
import { viewerProvide, vuetify } from "@ogw_tests/utils";
import FactorFilterPanel from "@ogw_front/components/FactorFilterPanel.vue";
import type { FactorFilterState } from "@ogw_internal/stores/hybrid_viewer/filters_state";
import { VSelect } from "vuetify/components";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { useViewersStore } from "@ogw_front/stores/viewers";
// Node imports
import { setTimeout as wait } from "node:timers/promises";

const DATA_ID = "12345678901234567890123456789012";
const OTHER_VIEWER_DATA_ID = "99999999999999999999999999999999";
const DEFAULT_VALUE = 0.5;
const NEUTRAL_VALUE = 0;
const DEBOUNCE_WAIT = 300;
const TIMEOUT = 5000;

type ApplyFactor = () => Promise<void>;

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

// The state of the tool in the viewer: the panel binds to it
function createFilter(): FactorFilterState {
  return reactive({
    targetAllVisible: true,
    selectedDatasetIds: [],
    factor: DEFAULT_VALUE,
    appliedFactor: undefined,
  });
}

// Like the tool, which remembers the factor it sent
function mockApplyFactor(filter: FactorFilterState): Mock<ApplyFactor> {
  return vi.fn<ApplyFactor>(async () => {
    filter.appliedFactor = filter.factor;
    await Promise.resolve();
  });
}

async function mountOpenedPanel(
  applyFactor: ApplyFactor,
  filter: FactorFilterState,
): Promise<VueWrapper> {
  const wrapper = await mountSuspended(FactorFilterPanel, {
    global: { provide: viewerProvide, plugins: [vuetify] },
    props: {
      show: false,
      title: "Exploded View",
      label: "Explode Factor",
      testIdPrefix: "explode",
      filter,
      applyFactor,
      escapeFunction: vi.fn<() => void>(),
      factorRange: {
        min: 0,
        max: 2,
        defaultValue: DEFAULT_VALUE,
        neutralValue: NEUTRAL_VALUE,
      },
    },
  });
  await wrapper.setProps({ show: true });
  await flushPromises();
  return wrapper;
}

async function settle(): Promise<void> {
  await wait(DEBOUNCE_WAIT);
  await flushPromises();
}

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
      await settle();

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
      await settle();
      applyFactor.mockClear();
      await wrapper.find('[data-testid="removeExplodeButton"]').trigger("click");
      await settle();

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
      await settle();
      await wrapper.find('[data-testid="removeExplodeButton"]').trigger("click");
      await settle();
      applyFactor.mockClear();
      await wrapper.find('[data-testid="resetExplodeButton"]').trigger("click");
      await settle();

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
      await settle();
      await wrapper.find('[data-testid="explodeTargetAllVisibleSwitch"] input').setValue(false);
      await wrapper.findComponent(VSelect).setValue([DATA_ID]);
      await settle();
      useViewersStore().contents = { viewer_1: [OTHER_VIEWER_DATA_ID] };
      await settle();

      expect(filter.selectedDatasetIds).not.toContain(DATA_ID);
    },
    TIMEOUT,
  );
});
