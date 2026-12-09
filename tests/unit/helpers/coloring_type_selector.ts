// Third party imports
import { type VueWrapper, flushPromises } from "@vue/test-utils";
import type { AttributeRange } from "@ogw_front/types/attribute";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import ColoringTypeSelector from "@ogw_front/components/Viewer/Options/ColoringTypeSelector.vue";
import { vuetify } from "@ogw_tests/utils";

const ID = "12345678901234567890123456789012";

const OPACITY = 0.5;

const COLOR = { red: 255, green: 0, blue: 0, alpha: OPACITY };

const RANGE: AttributeRange = [0, 1];

async function mountSelector(coloringStyleKey: string): Promise<VueWrapper> {
  const wrapper = await mountSuspended(ColoringTypeSelector, {
    global: {
      plugins: [vuetify],
      stubs: {
        ViewerOptionsAttributeSelector: true,
        ViewerOptionsColorPicker: true,
        ViewerOptionsTexturesSelector: true,
      },
    },
    props: {
      dataId: ID,
      coloring_style_key: coloringStyleKey,
      color: COLOR,
      opacity: OPACITY,
      vertex_attribute_name: "points",
      vertex_attribute_range: RANGE,
    },
  });
  await flushPromises();
  return wrapper;
}

export { mountSelector };
