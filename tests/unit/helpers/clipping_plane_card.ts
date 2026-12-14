// Third party imports
import type { VueWrapper } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import ClippingPlaneCard from "@ogw_front/components/ClippingPlaneCard.vue";
import type { ClippingPlaneGeometry } from "@ogw_front/composables/clipping_planes_widget_entries";
import { vuetify } from "@ogw_tests/utils";

async function mountCard(plane: ClippingPlaneGeometry): Promise<VueWrapper> {
  const wrapper = await mountSuspended(ClippingPlaneCard, {
    global: { plugins: [vuetify] },
    props: { plane, index: 0 },
  });
  return wrapper;
}

function paste(field: Element, text: string): boolean {
  const event = new Event("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "clipboardData", { value: { getData: (): string => text } });
  return field.dispatchEvent(event);
}

function axisInput(wrapper: VueWrapper, testId: string, axis: number): Element {
  const element = wrapper.findAll(`[data-testid="${testId}"] input`)[axis]?.element;
  if (!element) {
    throw new Error(`No ${testId} input for axis ${axis}`);
  }
  return element;
}

export { axisInput, mountCard, paste };
