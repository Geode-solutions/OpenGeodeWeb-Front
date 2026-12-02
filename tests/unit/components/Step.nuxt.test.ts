import { computed, ref, shallowRef } from "vue";
import { describe, expect, test } from "vitest";
import ResizeObserver from "resize-observer-polyfill";
import { mount } from "@vue/test-utils";

import ObjectSelector from "@ogw_front/components/ObjectSelector.vue";
import Step from "@ogw_front/components/Step.vue";
import { useStepperTree } from "@ogw_front/composables/stepper_tree.js";

import { vuetify } from "@ogw_tests/utils";

globalThis.ResizeObserver = ResizeObserver;

describe("step", () => {
  test("brep", () => {
    const geode_object_type = ref("BRep");
    const files = ref<File[]>([]);
    const stepper_tree = useStepperTree(
      [
        {
          step_title: "Confirm the data type",
          component: {
            component_name: shallowRef(ObjectSelector),
            component_options: {
              filenames: computed(() => files.value.map((file) => file.name)),
              key: "",
            },
          },
          chips: computed(() => [geode_object_type.value].filter((chip) => chip !== "")),
        },
      ],
      { geode_object_type },
    );
    const wrapper = mount(
      {
        components: { Step },
        // ObjectSelector has an async setup: in the app, NuxtPage provides the Suspense boundary
        template:
          '<Suspense><v-stepper-vertical><Step :stepIndex="0" :stepperTree="stepperTree" /></v-stepper-vertical></Suspense>',
        setup() {
          return { stepperTree: stepper_tree };
        },
      },
      {
        global: {
          plugins: [vuetify],
        },
      },
    );

    expect(wrapper.exists()).toBe(true);
  });
});
