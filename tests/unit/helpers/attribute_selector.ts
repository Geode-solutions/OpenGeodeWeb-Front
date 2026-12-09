// Third party imports
import type { AttributeColorMap, AttributeRange } from "@ogw_front/types/attribute";
import { type VueWrapper, flushPromises } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import AttributeRangeSelector from "@ogw_front/components/Viewer/Options/AttributeRangeSelector.vue";
import AttributeSelector from "@ogw_front/components/Viewer/Options/AttributeSelector.vue";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { vuetify } from "@ogw_tests/utils";

const ATTRIBUTE_RANGE: AttributeRange = [0, 1];
const VERTEX_SCHEMAS = {
  names: back_schemas.opengeodeweb_back.vertex_attribute_names,
  range: back_schemas.opengeodeweb_back.vertex_attribute_range,
};
const MODEL_VERTEX_SCHEMAS = {
  names: back_schemas.opengeodeweb_back.model_component_vertex_attribute_names,
  range: back_schemas.opengeodeweb_back.model_component_vertex_attribute_range,
};

function makeAttribute(attribute_name: string, time_steps: number[]): Record<string, unknown> {
  return {
    attribute_name,
    attribute_id: attribute_name,
    nb_items: 1,
    time_steps,
  };
}

async function mountAttributeSelector(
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

// The attribute selector of a model component
async function mountModelAttributeSelector(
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

async function mountAttributeRangeSelector(minimum: number, maximum: number): Promise<VueWrapper> {
  const wrapper = await mountSuspended(AttributeRangeSelector, {
    global: { plugins: [vuetify] },
    props: { minimum, maximum },
  });
  await flushPromises();
  return wrapper;
}

export {
  VERTEX_SCHEMAS,
  makeAttribute,
  mountAttributeRangeSelector,
  mountAttributeSelector,
  mountModelAttributeSelector,
};
