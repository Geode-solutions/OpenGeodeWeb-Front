// Third party imports
import { type Mock, vi } from "vitest";
import { type VueWrapper, flushPromises } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import FactorFilterPanel from "@ogw_front/components/FactorFilterPanel.vue";
import { vuetify } from "@ogw_tests/utils";

const DEFAULT_VALUE = 0.5;
const NEUTRAL_VALUE = 0;

type SetFactor = (ids: string[], factor: number) => Promise<void>;

function mockSetFactor(): Mock<SetFactor> {
  return vi.fn<SetFactor>().mockResolvedValue();
}

// Mounts the exploded view panel closed, then opens it
async function mountOpenedPanel(setFactor: SetFactor): Promise<VueWrapper> {
  const wrapper = await mountSuspended(FactorFilterPanel, {
    global: { plugins: [vuetify] },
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

export { DEFAULT_VALUE, NEUTRAL_VALUE, mockSetFactor, mountOpenedPanel };
