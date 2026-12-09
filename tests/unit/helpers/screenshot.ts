// Third party imports
import type { VueWrapper } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { vi } from "vitest";

// Local imports
import Screenshot from "@ogw_front/components/Screenshot.vue";
import { vuetify } from "@ogw_tests/utils";

function sizeInput(wrapper: VueWrapper, id: string): string {
  // oxlint-disable-next-line no-unsafe-type-assertion -- the DOM input value is a string
  return (wrapper.find(`[data-testid="${id}"] input`).element as HTMLInputElement).value;
}

async function mountScreenshot(): Promise<Record<string, unknown>> {
  const wrapper = await mountSuspended(Screenshot, {
    global: { plugins: [vuetify] },
    props: { modelValue: true, escapeFunction: vi.fn<() => void>() },
  });
  return wrapper.vm;
}

export { mountScreenshot, sizeInput };
