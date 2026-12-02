// Third party imports
import { type Mock, beforeEach, describe, expect, test, vi } from "vitest";
import { type VueWrapper, flushPromises } from "@vue/test-utils";

// Local imports
import { viewerProvide, vuetify } from "@ogw_tests/utils";
import FactorFilterPanel from "@ogw_front/components/FactorFilterPanel.vue";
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

type SetFactor = (ids: string[], factor: number) => Promise<void>;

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

function mockSetFactor(): Mock<SetFactor> {
  return vi.fn<SetFactor>().mockResolvedValue();
}

async function mountOpenedPanel(setFactor: SetFactor): Promise<VueWrapper> {
  const wrapper = await mountSuspended(FactorFilterPanel, {
    global: { provide: viewerProvide, plugins: [vuetify] },
    props: {
      show: false,
      title: "Exploded View",
      label: "Explode Factor",
      testIdPrefix: "explode",
      setFactor,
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
    "applies the default factor once when opened",
    async () => {
      const setFactor = mockSetFactor();
      await mountOpenedPanel(setFactor);
      await settle();

      expect(setFactor.mock.calls).toStrictEqual([[[DATA_ID], DEFAULT_VALUE]]);
    },
    TIMEOUT,
  );

  test(
    "remove sends a single request with the neutral factor",
    async () => {
      const setFactor = mockSetFactor();
      const wrapper = await mountOpenedPanel(setFactor);
      await settle();
      setFactor.mockClear();
      await wrapper.find('[data-testid="removeExplodeButton"]').trigger("click");
      await settle();

      expect(setFactor.mock.calls).toStrictEqual([[[DATA_ID], NEUTRAL_VALUE]]);
    },
    TIMEOUT,
  );

  test(
    "reset sends a single request with the default factor",
    async () => {
      const setFactor = mockSetFactor();
      const wrapper = await mountOpenedPanel(setFactor);
      await settle();
      await wrapper.find('[data-testid="removeExplodeButton"]').trigger("click");
      await settle();
      setFactor.mockClear();
      await wrapper.find('[data-testid="resetExplodeButton"]').trigger("click");
      await settle();

      expect(setFactor.mock.calls).toStrictEqual([[[DATA_ID], DEFAULT_VALUE]]);
    },
    TIMEOUT,
  );

  test(
    "does not send a selected data that left the viewer",
    async () => {
      const setFactor = mockSetFactor();
      const wrapper = await mountOpenedPanel(setFactor);
      await settle();
      await wrapper.find('[data-testid="explodeTargetAllVisibleSwitch"] input').setValue(false);
      await wrapper.findComponent(VSelect).setValue([DATA_ID]);
      await settle();
      setFactor.mockClear();
      useViewersStore().contents = { viewer_1: [OTHER_VIEWER_DATA_ID] };
      await settle();

      expect(setFactor.mock.calls.flatMap(([ids]) => ids)).not.toContain(DATA_ID);
    },
    TIMEOUT,
  );
});
