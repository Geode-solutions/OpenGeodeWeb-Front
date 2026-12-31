// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import type { PhysicalProperty } from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";

// Local imports
import {
  component as physicalComponent,
  physicalProperty,
} from "@ogw_tests/unit/helpers/physical_properties";
import type { ModelTreeItem } from "@ogw_front/types/props/viewer/object_tree";
import { component } from "@ogw_tests/unit/helpers/data_store";
import { mount } from "@ogw_tests/unit/helpers/composable_mount";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStore } from "@ogw_front/stores/data";
import { useModelTreeRows } from "@ogw_front/composables/model_tree_rows";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

vi.setConfig({ testTimeout: 10_000 });

const MODEL_ID = "cube";
const PLAIN_MODEL_ID = "plain";
const COMPONENTS = "section:components";
const PROPERTIES = "section:physical_properties";
const POROSITY = "physical_properties:porosity";
const PRESSURE = "physical_properties:boundary_pressure";

const POROSITY_VALUE = 0.2;
const NB_COMPONENT_TYPES = 2;
const NB_PROPERTIES = 2;

const stored: Record<string, PhysicalProperty[]> = {
  [MODEL_ID]: [
    physicalProperty("porosity", "porosity", [physicalComponent("block", [POROSITY_VALUE])]),
    physicalProperty("boundary_pressure", "pressure", [physicalComponent("top", [1])]),
  ],
  [PLAIN_MODEL_ID]: [],
};

type BackRequest = (request: {
  params: { id: string };
}) => Promise<{ physical_properties: PhysicalProperty[] }>;

vi.mock(import("@ogw_front/stores/back") as Promise<unknown>, () => ({
  useBackStore: (): { request: BackRequest } => ({
    request: async ({ params }): Promise<{ physical_properties: PhysicalProperty[] }> => {
      const response = await Promise.resolve({ physical_properties: stored[params.id] ?? [] });
      return response;
    },
  }),
}));

function ids(items: readonly ModelTreeItem[] | undefined): string[] {
  return (items ?? []).map(({ id }) => id);
}

// The tree of a viewer is saved and restored: each test opens the model in its own viewer
async function openModel(
  modelId: string,
  viewerId: string = crypto.randomUUID(),
): Promise<ReturnType<typeof useModelTreeRows>> {
  const dataStore = useDataStore();
  await dataStore.addComponents({
    data_id: modelId,
    geode_id: modelId,
    viewer_object_type: "model",
    geode_object_type: "BRep",
    mesh_components: [
      component("block", "Block", 1),
      component("top", "Surface", 2),
      component("side", "Surface", 3),
    ],
    collection_components: [],
  });
  await dataStore.addPhysicalProperties(modelId);
  useTreeviewStore(viewerId).displayAdditionalTree(modelId, modelId, "BRep");
  const { result: rows } = mount(() => useModelTreeRows(viewerId, modelId));
  await vi.waitFor(() => {
    expect(rows.components.value).toHaveLength(NB_COMPONENT_TYPES);
    expect(rows.propertiesById.value.size).toBe(stored[modelId]?.length);
  });
  return rows;
}

describe("rows of a model tree", () => {
  beforeEach(async () => {
    setupActivePinia();
    await useDataStore().clear();
  });

  test("the components and the physical properties are each under their title", async () => {
    const { items } = await openModel(MODEL_ID);

    expect(items.value.map(({ title }) => title)).toStrictEqual([
      "Components",
      "Physical properties",
    ]);
    expect(ids(items.value[0]?.children).toSorted()).toStrictEqual(["Block", "Surface"]);
    expect(ids(items.value[1]?.children)).toStrictEqual([PRESSURE, POROSITY]);
  });

  test("a model without physical properties lists its components without any title", async () => {
    const { items, components } = await openModel(PLAIN_MODEL_ID);

    expect(items.value).toStrictEqual(components.value);
  });

  test("the search is on both sections, those without a match are left out", async () => {
    const { items, search } = await openModel(MODEL_ID);
    search.value = "top";

    expect(ids(items.value)).toStrictEqual([COMPONENTS, PROPERTIES]);
    expect(ids(items.value[0]?.children)).toStrictEqual(["Surface"]);
    expect(ids(items.value[1]?.children)).toStrictEqual([PRESSURE]);

    search.value = "porosity";

    expect(ids(items.value)).toStrictEqual([PROPERTIES]);
    expect(ids(items.value[0]?.children)).toStrictEqual([POROSITY]);
  });

  test("the filter has the types of components and the properties", async () => {
    const { items, filterOptions, availableFilterOptions } = await openModel(MODEL_ID);

    expect(availableFilterOptions.value.slice(NB_COMPONENT_TYPES)).toStrictEqual([
      "Boundary pressure",
      "Porosity",
    ]);
    expect(availableFilterOptions.value).toHaveLength(NB_COMPONENT_TYPES + NB_PROPERTIES);

    filterOptions.value.Porosity = false;

    expect(ids(items.value[1]?.children)).toStrictEqual([PRESSURE]);
    expect(items.value[0]?.children).toHaveLength(NB_COMPONENT_TYPES);
  });

  test("the sections are open at first, and stay as the user leaves them", async () => {
    const viewerId = crypto.randomUUID();
    const { opened } = await openModel(MODEL_ID, viewerId);

    expect(opened.value).toStrictEqual([COMPONENTS, PROPERTIES]);

    opened.value = [PROPERTIES, POROSITY];

    expect(opened.value).toStrictEqual([PROPERTIES, POROSITY]);
    expect(useTreeviewStore(viewerId).opened_views).toContainEqual(
      expect.objectContaining({
        id: MODEL_ID,
        opened: [POROSITY],
        folded_sections: [COMPONENTS],
      }),
    );
  });

  test("everything unfolds and folds at once, down to the first rows of the sections", async () => {
    const { opened, isCollapsed, expandAll, collapseAll } = await openModel(MODEL_ID);

    expect(isCollapsed.value).toBe(true);

    expandAll();

    expect(isCollapsed.value).toBe(false);
    expect(opened.value).toStrictEqual(
      expect.arrayContaining([COMPONENTS, PROPERTIES, "Block", "Surface", PRESSURE, POROSITY]),
    );

    collapseAll();

    expect(isCollapsed.value).toBe(true);
    expect(opened.value).toStrictEqual([COMPONENTS, PROPERTIES]);
  });
});
