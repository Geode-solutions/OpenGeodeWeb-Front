// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

// Local imports
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import { mountModelAttributeSelector } from "@ogw_tests/unit/helpers/attribute_selector";

const ATTRIBUTES = [
  {
    attribute_name: "geode_implicit_attribute",
    attribute_id: "geode_implicit_attribute",
    nb_items: 1,
    time_steps: [],
  },
  {
    attribute_name: "depth",
    attribute_id: "depth",
    nb_items: 1,
    time_steps: [],
  },
];

type BackRequest = (
  request: { schema: { $id: string } },
  options?: { response_function: (response: unknown) => void },
) => unknown;

const objectTypesById = new Map<DataId, GeodeObjectType>();
const groupTargets = ref<DataId[] | undefined>(undefined);

vi.mock(import("@ogw_front/stores/back") as Promise<unknown>, () => ({
  useBackStore: (): { request: unknown } => ({
    request: vi.fn<BackRequest>().mockImplementation(({ schema }, options) => {
      if (schema.$id.endsWith("attribute_range")) {
        return { min_values: [0], max_values: [1], no_data: false };
      }
      const response = { attributes: ATTRIBUTES };
      options?.response_function(response);
      return response;
    }),
  }),
}));

vi.mock(import("@ogw_front/stores/data") as Promise<unknown>, () => ({
  useDataStore: (): { item: (id: DataId) => Promise<{ geode_object_type: GeodeObjectType }> } => ({
    item: async (id: DataId): Promise<{ geode_object_type: GeodeObjectType }> => {
      await Promise.resolve();
      const geodeObjectType = objectTypesById.get(id);
      if (geodeObjectType === undefined) {
        throw new Error(`Item not found: ${id}`);
      }
      return { geode_object_type: geodeObjectType };
    },
  }),
}));

vi.mock(import("@ogw_front/composables/batch_style") as Promise<unknown>, () => ({
  useBatchGroup: (): Ref<DataId[] | undefined> => groupTargets,
}));

describe("attributeSelector default colormap", () => {
  beforeEach(() => {
    objectTypesById.clear();
    groupTargets.value = undefined;
  });

  test.each<GeodeObjectType>(["ImplicitStructuralModel", "ImplicitCrossSection"])(
    "defaults to the implicit colormap for geode_implicit_attribute on %s",
    async (geodeObjectType) => {
      objectTypesById.set("model-1", geodeObjectType);
      const wrapper = await mountModelAttributeSelector("model-1", "geode_implicit_attribute");

      expect(wrapper.emitted("update:attributeColorMap")?.at(-1)).toStrictEqual(["implicit"]);
    },
  );

  test("defaults to batlow for other attributes on an implicit model", async () => {
    objectTypesById.set("model-1", "ImplicitStructuralModel");
    const wrapper = await mountModelAttributeSelector("model-1", "depth");

    expect(wrapper.emitted("update:attributeColorMap")?.at(-1)).toStrictEqual(["batlow"]);
  });

  test.each<GeodeObjectType>(["StructuralModel", "CrossSection", "BRep"])(
    "defaults to batlow for geode_implicit_attribute on %s",
    async (geodeObjectType) => {
      objectTypesById.set("model-1", geodeObjectType);
      const wrapper = await mountModelAttributeSelector("model-1", "geode_implicit_attribute");

      expect(wrapper.emitted("update:attributeColorMap")?.at(-1)).toStrictEqual(["batlow"]);
    },
  );

  test("keeps a custom colormap already stored for geode_implicit_attribute", async () => {
    objectTypesById.set("model-1", "ImplicitStructuralModel");
    const wrapper = await mountModelAttributeSelector(
      "model-1",
      "geode_implicit_attribute",
      "berlin",
    );

    expect(wrapper.emitted("update:attributeColorMap")).toBeUndefined();
  });

  test("defaults to the implicit colormap for a group of implicit models", async () => {
    objectTypesById.set("model-1", "ImplicitCrossSection");
    groupTargets.value = ["model-1", "model-2"];
    const wrapper = await mountModelAttributeSelector("model-1");

    await wrapper.setProps({ attributeName: "geode_implicit_attribute" });
    await flushPromises();

    expect(wrapper.emitted("update:attributeColorMap")?.at(-1)).toStrictEqual(["implicit"]);
  });
});
