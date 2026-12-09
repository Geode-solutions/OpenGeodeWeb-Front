// Third party imports
import type { VueWrapper } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { vi } from "vitest";

// Local imports
import Screenshot from "@ogw_front/components/Screenshot.vue";
import { vuetify } from "@ogw_tests/utils";

function sizeInput(wrapper: VueWrapper, id: string): string {
  return wrapper.find<HTMLInputElement>(`[data-testid="${id}"] input`).element.value;
}

// Mounts the opened screenshot dialog and returns its state
async function mountScreenshot(): Promise<Record<string, unknown>> {
  const wrapper = await mountSuspended(Screenshot, {
    global: { plugins: [vuetify] },
    props: { modelValue: true, escapeFunction: vi.fn<() => void>() },
  });
  return wrapper.vm;
}

export { mountScreenshot, sizeInput };
