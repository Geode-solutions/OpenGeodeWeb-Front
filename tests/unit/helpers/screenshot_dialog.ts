// Third party imports
import type { VueWrapper } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { vi } from "vitest";

// Local imports
import { mockAs, viewerProvide, vuetify } from "@ogw_tests/utils";
import Screenshot from "@ogw_front/components/Screenshot.vue";

function sizeInput(wrapper: VueWrapper, id: string): string {
  return wrapper.find<HTMLInputElement>(`[data-testid="${id}"] input`).element.value;
}

// Mounts the opened screenshot dialog and returns its state
async function mountScreenshot(): Promise<Record<string, unknown>> {
  const wrapper = await mountSuspended(Screenshot, {
    global: { provide: viewerProvide, plugins: [vuetify] },
    props: { modelValue: true, escapeFunction: vi.fn<() => void>() },
  });
  // The test reads and writes the dialog state through its instance
  return mockAs<Record<string, unknown>>(wrapper.vm);
}

export { mountScreenshot, sizeInput };
