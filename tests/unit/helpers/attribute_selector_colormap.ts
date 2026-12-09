// Third party imports
import { type VueWrapper, flushPromises } from "@vue/test-utils";
import type { AttributeColorMap } from "@ogw_front/types/attribute";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import { ATTRIBUTE_RANGE } from "@ogw_tests/unit/helpers/attribute_selector";
import AttributeSelector from "@ogw_front/components/Viewer/Options/AttributeSelector.vue";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { vuetify } from "@ogw_tests/utils";

const MODEL_VERTEX_SCHEMAS = {
  names: back_schemas.opengeodeweb_back.model_component_vertex_attribute_names,
  range: back_schemas.opengeodeweb_back.model_component_vertex_attribute_range,
};

async function mountSelector(
  dataId: DataId,
  attributeName?: string,
  attributeColorMap?: AttributeColorMap,
): Promise<VueWrapper> {
  const wrapper = await mountSuspended(AttributeSelector, {
    global: { plugins: [vuetify] },
    props: {
      dataId,
      componentIds: ["surface-1"],
      schemas: MODEL_VERTEX_SCHEMAS,
      attributeName,
      attributeItem: 0,
      attributeRange: ATTRIBUTE_RANGE,
      attributeColorMap,
    },
  });
  await flushPromises();
  return wrapper;
}

export { mountSelector };
