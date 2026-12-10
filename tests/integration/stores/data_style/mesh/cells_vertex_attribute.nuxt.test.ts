// Third party imports
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { assertDefined } from "@ogw_tests/utils";
import { cleanupBackend } from "@ogw_server/utils/cleanup";
import { isAttributeValid } from "@ogw_internal/stores/data_style/attribute_valid";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const mesh_cells_schemas = viewer_schemas.opengeodeweb_viewer.mesh.cells;
const file_name = "test.og_rgd2d";
const geode_object = "RegularGrid2D";
const MINIMUM_RANGE = 10;
const MAXIMUM_RANGE = 20;
const ALTERNATE_RANGE_MAX = 100;
const range: [number, number] = [MINIMUM_RANGE, MAXIMUM_RANGE];
const STORED_CONFIG_MESSAGE = "Expected a defined stored config value";

let id = "";
let projectFolderPath = "";

describe("mesh cells vertex attribute", () => {
  beforeAll(async () => {
    id = "";
    projectFolderPath = "";
    ({ id, projectFolderPath } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  afterAll(async () => {
    await cleanupBackend(projectFolderPath);
  });

  describe("cells vertex attribute", () => {
    test("coloring vertex attribute - guard on missing parameters", () => {
      expect(
        isAttributeValid({
          name: "points",
          item: 0,
          minimum: undefined,
          maximum: undefined,
          colorMap: undefined,
        }),
      ).toBe(false);
    });

    test("coloring vertex attribute - set range and colormap", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const spy = vi.spyOn(viewerStore, "request");
      const vertex_attribute = { name: "points", item: 2 };
      const colorMap = "budaS";
      const result = dataStyleStore.setMeshCellsVertexAttribute(id, {
        name: vertex_attribute.name,
        item: vertex_attribute.item,
        minimum: range[0],
        maximum: range[1],
        colorMap,
      });

      expect(result).toBeInstanceOf(Promise);

      await result;
      const schema = mesh_cells_schemas.attribute.vertex.attribute;
      const name = dataStyleStore.meshCellsVertexAttributeName(id);
      const item = dataStyleStore.meshCellsVertexAttributeItem(id);

      expect(spy).toHaveBeenCalledWith({
        schema,
        // oxlint-disable-next-line no-unsafe-assignment -- expect.objectContaining is untyped by design, this is a vitest matcher not a plain object.
        params: expect.objectContaining({ id, name, item, minimum: range[0], maximum: range[1] }),
      });
      expect(dataStyleStore.meshCellsVertexAttributeRange(id)).toStrictEqual(range);
      expect(dataStyleStore.meshCellsVertexAttributeColorMap(id)).toBe(colorMap);
    });

    test("coloring vertex attribute - item switching", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const spy = vi.spyOn(viewerStore, "request");
      const schema = mesh_cells_schemas.attribute.vertex.attribute;

      await dataStyleStore.setMeshCellsVertexAttribute(id, {
        name: "points",
        item: 0,
        minimum: 0,
        maximum: MAXIMUM_RANGE,
        colorMap: "batlow",
      });
      await dataStyleStore.setMeshCellsVertexAttributeColorMap(id, "oleron");
      await dataStyleStore.setMeshCellsVertexAttributeRange(id, MINIMUM_RANGE, ALTERNATE_RANGE_MAX);
      await dataStyleStore.setMeshCellsVertexAttribute(id, {
        name: "points",
        item: 0,
        minimum: MINIMUM_RANGE,
        maximum: ALTERNATE_RANGE_MAX,
        colorMap: "oleron",
      });

      await dataStyleStore.setMeshCellsVertexAttributeItem(id, 1);
      await dataStyleStore.setMeshCellsVertexAttribute(id, {
        name: "points",
        item: 1,
        minimum: 0,
        maximum: MAXIMUM_RANGE,
        colorMap: "berlin",
      });

      expect(dataStyleStore.meshCellsVertexAttributeItem(id)).toBe(1);
      expect(dataStyleStore.meshCellsVertexAttributeRange(id)).toStrictEqual([0, MAXIMUM_RANGE]);
      expect(spy).toHaveBeenCalledWith({
        schema,
        // oxlint-disable-next-line no-unsafe-assignment -- expect.objectContaining is untyped by design, this is a vitest matcher not a plain object.
        params: expect.objectContaining({
          id,
          name: "points",
          item: 1,
          minimum: 0,
          maximum: MAXIMUM_RANGE,
        }),
      });
    });

    test("stored configs - restore previous item config", async () => {
      const dataStyleStore = useDataStyleStore();
      await dataStyleStore.setMeshCellsVertexAttributeItem(id, 0);
      const storedConfig0 = dataStyleStore.meshCellsVertexAttributeStoredConfig(id, "points", 0);
      await dataStyleStore.setMeshCellsVertexAttribute(id, {
        name: "points",
        item: 0,
        minimum: assertDefined(storedConfig0.minimum, STORED_CONFIG_MESSAGE),
        maximum: assertDefined(storedConfig0.maximum, STORED_CONFIG_MESSAGE),
        colorMap: assertDefined(storedConfig0.colorMap, STORED_CONFIG_MESSAGE),
      });

      expect(dataStyleStore.meshCellsVertexAttributeItem(id)).toBe(0);
      expect(dataStyleStore.meshCellsVertexAttributeRange(id)).toStrictEqual([
        MINIMUM_RANGE,
        ALTERNATE_RANGE_MAX,
      ]);
      expect(dataStyleStore.meshCellsVertexAttributeColorMap(id)).toBe("oleron");
    });

    test("stored configs - select polygon_arround_vertex", async () => {
      const dataStyleStore = useDataStyleStore();
      const result = dataStyleStore.setMeshCellsVertexAttribute(id, {
        name: "polygon_arround_vertex",
        item: 0,
        minimum: 0,
        maximum: MINIMUM_RANGE,
        colorMap: "batlow",
      });

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.meshCellsVertexAttributeName(id)).toBe("polygon_arround_vertex");
      expect(dataStyleStore.meshCellsVertexAttributeItem(id)).toBe(0);
      expect(dataStyleStore.meshCellsVertexAttributeRange(id)).toStrictEqual([0, MINIMUM_RANGE]);
      expect(dataStyleStore.meshCellsVertexAttributeColorMap(id)).toBe("batlow");
    });

    test("stored configs - switch back to points and verify state restoration", async () => {
      const dataStyleStore = useDataStyleStore();
      const vertex_attribute = { name: "points", item: 2 };
      const result = dataStyleStore.setMeshCellsVertexAttribute(id, {
        name: vertex_attribute.name,
        item: vertex_attribute.item,
        minimum: range[0],
        maximum: range[1],
        colorMap: "budaS",
      });

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.meshCellsVertexAttributeName(id)).toBe(vertex_attribute.name);
      expect(dataStyleStore.meshCellsVertexAttributeItem(id)).toBe(vertex_attribute.item);
      expect(dataStyleStore.meshCellsVertexAttributeRange(id)).toStrictEqual(range);
      expect(dataStyleStore.meshCellsVertexAttributeColorMap(id)).toBe("budaS");
    });
  });
});
