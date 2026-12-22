// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { component } from "@ogw_tests/unit/helpers/data_store";
import { getDefaultStyle } from "@ogw_front/utils/default_styles";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStore } from "@ogw_front/stores/data";

const DATA_ID_LENGTH = 32;

vi.setConfig({ testTimeout: 10_000 });

describe("useDataStore - collections", () => {
  setupActivePinia();

  beforeEach(async () => {
    const dataStore = useDataStore();
    await dataStore.clear();
  });

  test("addItem stores geode_id", async () => {
    const dataStore = useDataStore();
    const dataId = "a".repeat(DATA_ID_LENGTH);
    const geodeId = "01a08187-2c4c-7e64-85c5-52c3439f0626";
    await dataStore.addItem({
      data_id: dataId,
      geode_id: geodeId,
      name: "cube",
      viewer_object_type: "model" as const,
      geode_object_type: "BRep",
    });
    const stored = await dataStore.item(dataId);

    expect(stored.geode_id).toBe(geodeId);
  });

  test("addItem stores crs", async () => {
    const dataStore = useDataStore();
    const dataId = "b".repeat(DATA_ID_LENGTH);
    const crs = { authority: "EPSG", code: "2154", name: "RGF93 v1 / Lambert-93" };
    await dataStore.addItem({
      data_id: dataId,
      geode_id: "01a08187-2c4c-7e64-85c5-52c3439f0627",
      name: "points",
      viewer_object_type: "mesh" as const,
      geode_object_type: "PointSet3D",
      crs,
    });
    const stored = await dataStore.item(dataId);

    expect(stored.crs).toStrictEqual(crs);
  });

  test("addItem stores default_crs", async () => {
    const dataStore = useDataStore();
    const dataId = "c".repeat(DATA_ID_LENGTH);
    const defaultCrs = { name: "position_3D", dimension: 3 };
    await dataStore.addItem({
      data_id: dataId,
      geode_id: "01a08187-2c4c-7e64-85c5-52c3439f0628",
      name: "well",
      viewer_object_type: "model" as const,
      geode_object_type: "Well",
      default_crs: defaultCrs,
    });
    const stored = await dataStore.item(dataId);

    expect(stored.default_crs).toStrictEqual(defaultCrs);
  });

  test.each(["Wire", "Well"] as const)("%s default style has corners and lines only", (type) => {
    const style = getDefaultStyle(type);

    expect(style).toHaveProperty("corners");
    expect(style).toHaveProperty("lines");
    expect(style).not.toHaveProperty("surfaces");
  });

  test("getComponentRelations returns the boundaries and internals of a component", async () => {
    const dataStore = useDataStore();
    const modelId = "test_model_id";
    const otherModelId = "other_model_id";
    const surface = {
      ...component("surface", "Surface", 1),
      boundaries: ["line1", "line2"],
      internals: ["corner"],
    };
    const line1 = { ...component("line1", "Line", 2), boundaries: ["corner"] };
    const model = {
      data_id: modelId,
      geode_id: modelId,
      viewer_object_type: "model" as const,
      geode_object_type: "Section" as const,
      mesh_components: [
        surface,
        line1,
        component("line2", "Line", 3),
        component("corner", "Corner", 4),
      ],
      collection_components: [{ ...component("fault", "Fault", 0), items: ["surface"] }],
    };
    await dataStore.addComponents(model);
    await dataStore.addComponentRelations(model);
    const otherModel = {
      ...model,
      data_id: otherModelId,
      mesh_components: [{ ...surface, boundaries: ["line2"], internals: [] }],
    };
    await dataStore.addComponents(otherModel);
    await dataStore.addComponentRelations(otherModel);

    const relations = await dataStore.getComponentRelations(modelId, "surface");

    expect(relations.boundaries.map((boundary) => boundary.id).toSorted()).toStrictEqual([
      "line1",
      "line2",
    ]);
    expect(relations.internals).toStrictEqual([
      {
        id: "corner",
        geode_id: "corner",
        title: "corner",
        category: "Corner",
        block_id: 4,
        is_active: true,
      },
    ]);

    const faultRelations = await dataStore.getComponentRelations(modelId, "fault");

    expect(faultRelations).toStrictEqual({ boundaries: [], internals: [] });
  });

  test("fetchAllComponentRelations groups the relations of a model by parent", async () => {
    const dataStore = useDataStore();
    const modelId = "test_model_id";
    const model = {
      data_id: modelId,
      geode_id: modelId,
      viewer_object_type: "model" as const,
      geode_object_type: "Section" as const,
      mesh_components: [
        {
          ...component("surface", "Surface", 1),
          boundaries: ["line1", "line2"],
          internals: ["corner"],
        },
        { ...component("line1", "Line", 2), boundaries: ["corner"] },
        component("line2", "Line", 3),
        component("corner", "Corner", 4),
      ],
      collection_components: [{ ...component("fault", "Fault", 0), items: ["surface"] }],
    };
    await dataStore.addComponents(model);
    await dataStore.addComponentRelations(model);
    await dataStore.addComponents({ ...model, data_id: "other_model_id" });
    await dataStore.addComponentRelations({
      ...model,
      data_id: "other_model_id",
      mesh_components: [{ ...component("line2", "Line", 3), boundaries: ["corner"] }],
    });

    const relations = await dataStore.fetchAllComponentRelations(
      modelId,
      await dataStore.getAllMeshComponents(modelId),
    );

    // The collection link of the fault is not a boundary nor an internal relation
    expect(Object.keys(relations).toSorted()).toStrictEqual(["line1", "surface"]);
    expect(relations.surface?.boundaries.map((boundary) => boundary.id).toSorted()).toStrictEqual([
      "line1",
      "line2",
    ]);
    expect(relations.surface?.internals.map((internal) => internal.id)).toStrictEqual(["corner"]);
    expect(relations.line1?.boundaries.map((boundary) => boundary.category)).toStrictEqual([
      "Corner",
    ]);
    expect(relations.line1?.internals).toStrictEqual([]);
  });

  describe("isViewable", () => {
    // A testing pinia per test: its getters can be overridden by setDataItems
    beforeEach(() => {
      setupActivePinia();
    });

    test("follows is_viewable, then the object type", () => {
      const dataStore = useDataStore();
      setDataItems([
        { data_id: "flagged", geode_object_type: "BRep", is_viewable: false },
        { data_id: "brep", geode_object_type: "BRep" },
        { data_id: "stack", geode_object_type: "HorizonStack3D" },
        { data_id: "problem", geode_object_type: "PhysicalProblem" },
      ]);

      expect(dataStore.isViewable("flagged")).toBe(false);
      expect(dataStore.isViewable("brep")).toBe(true);
      expect(dataStore.isViewable("stack")).toBe(false);
      expect(dataStore.isViewable("problem")).toBe(false);
    });

    test("a missing data is not viewable", () => {
      const dataStore = useDataStore();
      setDataItems([]);

      expect(dataStore.isViewable("missing")).toBe(false);
    });
  });

  describe("fetchIsViewable", () => {
    test("reads a data just written, before the live items show it", async () => {
      const dataStore = useDataStore();
      await dataStore.addItem({
        data_id: "written",
        geode_id: "written",
        viewer_object_type: "mesh",
        geode_object_type: "PointSet3D",
        is_viewable: true,
      });

      await expect(dataStore.fetchIsViewable("written")).resolves.toBe(true);
      await expect(dataStore.fetchIsViewable("missing")).resolves.toBe(false);
    });
  });
});
