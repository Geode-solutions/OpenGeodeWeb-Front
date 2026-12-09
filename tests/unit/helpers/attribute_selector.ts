// Third party imports
import { type VueWrapper, flushPromises } from "@vue/test-utils";
import type { AttributeRange } from "@ogw_front/types/attribute";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import AttributeSelector from "@ogw_front/components/Viewer/Options/AttributeSelector.vue";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { vuetify } from "@ogw_tests/utils";

const ATTRIBUTE_RANGE: AttributeRange = [0, 1];

const VERTEX_SCHEMAS = {
  names: back_schemas.opengeodeweb_back.vertex_attribute_names,
  range: back_schemas.opengeodeweb_back.vertex_attribute_range,
};

function makeAttribute(attributeName: string, timeSteps: number[]): Record<string, unknown> {
  return {
    attribute_name: attributeName,
    attribute_id: attributeName,
    nb_items: 1,
    time_steps: timeSteps,
  };
}

async function mountSelector(
  attributeName: string,
  attributeTimeStep?: number,
  attributeRange: AttributeRange = ATTRIBUTE_RANGE,
): Promise<VueWrapper> {
  const wrapper = await mountSuspended(AttributeSelector, {
    global: { plugins: [vuetify] },
    props: {
      dataId: "id",
      componentIds: undefined,
      schemas: VERTEX_SCHEMAS,
      attributeName,
      attributeItem: 0,
      attributeRange,
      attributeColorMap: "batlow",
      attributeTimeStep,
    },
  });
  await flushPromises();
  return wrapper;
}

export { ATTRIBUTE_RANGE, VERTEX_SCHEMAS, makeAttribute, mountSelector };
