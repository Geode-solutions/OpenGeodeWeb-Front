// Third party imports
import { describe, expect, test, vi } from "vitest";
import type { VNode } from "vue";
import { flushPromises } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import {
  VERTEX_SCHEMAS,
  makeAttribute,
  mountAttributeSelector,
} from "@ogw_tests/unit/helpers/attribute_selector";
import AttributeSelector from "@ogw_front/components/Viewer/Options/AttributeSelector.vue";
import type { ModelComponentId } from "@ogw_front/types/identifiers";
import type { NonEmptyArray } from "@ogw_front/utils/arrays";
import { vuetify } from "@ogw_tests/utils";

const OUT_OF_RANGE_STEP = 5;
const LAST_STEP = 2;
const HALF = 0.5;
const RANGE_MIN = 2;
const RANGE_MAX = 3;

type BackRequest = (
  request: { schema: { $id: string } },
  options?: { response_function: (response: unknown) => void },
) => unknown;

let nbNamesRequests = 0;

const ATTRIBUTES = [
  makeAttribute("temperature", [HALF, 1, 2]),
  makeAttribute("single_step", [3]),
  makeAttribute("plain", []),
];

vi.mock(import("@ogw_front/stores/back") as Promise<unknown>, () => ({
  useBackStore: (): { request: unknown } => ({
    request: vi.fn<BackRequest>().mockImplementation(({ schema }, options) => {
      if (schema.$id.endsWith("attribute_range")) {
        return { min_values: [RANGE_MIN], max_values: [RANGE_MAX], no_data: true };
      }
      nbNamesRequests += 1;
      options?.response_function({ attributes: ATTRIBUTES });
      return undefined;
    }),
  }),
}));
vi.mock(import("@ogw_front/composables/batch_style") as Promise<unknown>, () => ({
  useBatchGroup: (): Ref<undefined> => ref<undefined>(undefined),
}));

describe("attributeSelector time steps", () => {
  test("shows the slider and the current time for a series", async () => {
    const wrapper = await mountAttributeSelector("temperature", 1);

    expect(wrapper.find('[data-testid="timeStepSlider"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="timeStepValue"]').text()).toBe("timestep = 1");
  });

  test("hides the slider for a non temporal attribute", async () => {
    const wrapper = await mountAttributeSelector("plain");

    expect(wrapper.find('[data-testid="timeStepSlider"]').exists()).toBe(false);
    expect(wrapper.emitted("update:attributeTimeStep")).toBeUndefined();
  });

  test("hides the slider but selects step 0 for a single step series", async () => {
    const wrapper = await mountAttributeSelector("single_step");

    expect(wrapper.find('[data-testid="timeStepSlider"]').exists()).toBe(false);
    expect(wrapper.emitted("update:attributeTimeStep")?.at(-1)).toStrictEqual([0]);
  });

  test("selects step 0 when a series has no stored step", async () => {
    const wrapper = await mountAttributeSelector("temperature");

    expect(wrapper.emitted("update:attributeTimeStep")?.at(-1)).toStrictEqual([0]);
  });

  test("brings an out of range step back to 0", async () => {
    const wrapper = await mountAttributeSelector("temperature", OUT_OF_RANGE_STEP);

    expect(wrapper.emitted("update:attributeTimeStep")?.at(-1)).toStrictEqual([0]);
  });

  test("keeps a valid stored step when the series is selected", async () => {
    const wrapper = await mountAttributeSelector("temperature", LAST_STEP);

    expect(wrapper.emitted("update:attributeTimeStep")).toBeUndefined();
  });

  test("does not reset the range when the step changes", async () => {
    const wrapper = await mountAttributeSelector("temperature", 0);
    await wrapper.setProps({ attributeTimeStep: LAST_STEP });
    await flushPromises();

    expect(wrapper.emitted("update:attributeRange")).toBeUndefined();
  });

  test("requests the range of the selected attribute when it is unset", async () => {
    const wrapper = await mountAttributeSelector("plain", undefined, [undefined, undefined]);

    expect(wrapper.emitted("update:attributeRange")?.at(-1)).toStrictEqual([
      [RANGE_MIN, RANGE_MAX],
    ]);
    expect(wrapper.find('[data-testid="noDataInfo"]').exists()).toBe(true);
  });
});

describe("attributeSelector attribute names", () => {
  test("requests the names again only when the components change", async () => {
    const componentIds = ref<NonEmptyArray<ModelComponentId>>(["component"]);
    const rerenders = ref(0);
    const Parent = defineComponent({
      setup: () => (): VNode =>
        h("div", { "data-rerenders": rerenders.value }, [
          h(AttributeSelector, {
            dataId: "id",
            componentIds: componentIds.value,
            schemas: VERTEX_SCHEMAS,
          }),
        ]),
    });
    await mountSuspended(Parent, { global: { plugins: [vuetify] } });
    await flushPromises();
    const nbRequestsAfterMount = nbNamesRequests;

    rerenders.value += 1;
    await flushPromises();

    expect(nbNamesRequests).toBe(nbRequestsAfterMount);

    componentIds.value = ["other_component"];
    await flushPromises();

    expect(nbNamesRequests).toBe(nbRequestsAfterMount + 1);
  });
});
