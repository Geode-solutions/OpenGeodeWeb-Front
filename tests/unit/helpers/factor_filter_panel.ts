// Third party imports
import { type Mock, vi } from "vitest";
import { type VueWrapper, flushPromises } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { reactive } from "vue";

// Local imports
import { viewerProvide, vuetify } from "@ogw_tests/utils";
import FactorFilterPanel from "@ogw_front/components/FactorFilterPanel.vue";
import type { FactorFilterState } from "@ogw_internal/stores/hybrid_viewer/filters_state";

const DEFAULT_VALUE = 0.5;
const NEUTRAL_VALUE = 0;

type ApplyFactor = () => Promise<void>;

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

// Mounts the exploded view panel closed, then opens it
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

export { DEFAULT_VALUE, NEUTRAL_VALUE, createFilter, mockApplyFactor, mountOpenedPanel };
