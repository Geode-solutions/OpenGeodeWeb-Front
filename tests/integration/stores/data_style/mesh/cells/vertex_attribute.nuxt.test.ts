// Third party imports
import { beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import {
  MAXIMUM_RANGE,
  MINIMUM_RANGE,
  file_name,
  geode_object,
  mesh_cells_schemas,
  range,
} from "@ogw_tests/integration/helpers/data_style/mesh/cells";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { assertDefined } from "@ogw_tests/utils";
import { isAttributeValid } from "@ogw_internal/stores/data_style/remote/attribute_valid";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const ALTERNATE_RANGE_MAX = 100;
const STORED_CONFIG_MESSAGE = "Expected a defined stored config value";

let id = "";

describe("mesh cells", () => {
  beforeAll(async () => {
    id = "";
    ({ id } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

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
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const spy = vi.spyOn(viewerStore, "request");
      const vertex_attribute = { name: "points", item: 2 };
      const colorMap = "budaS";
      const result = dataStyleStore.setMeshCellsRemoteVertexAttribute(id, {
        name: vertex_attribute.name,
        item: vertex_attribute.item,
        minimum: range[0],
        maximum: range[1],
        colorMap,
      });

      expect(result).toBeInstanceOf(Promise);

      await result;
      const schema = mesh_cells_schemas.attribute.vertex.attribute;
      const name = dataStyleStore.meshCellsRemoteVertexAttributeName(id);
      const item = dataStyleStore.meshCellsRemoteVertexAttributeItem(id);

      expect(spy).toHaveBeenCalledWith({
        schema,
        // oxlint-disable-next-line no-unsafe-assignment -- expect.objectContaining is untyped by design, this is a vitest matcher not a plain object.
        params: expect.objectContaining({ id, name, item, minimum: range[0], maximum: range[1] }),
      });
      expect(dataStyleStore.meshCellsRemoteVertexAttributeRange(id)).toStrictEqual(range);
      expect(dataStyleStore.meshCellsRemoteVertexAttributeColorMap(id)).toBe(colorMap);
    });

    test("coloring vertex attribute - item switching", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const spy = vi.spyOn(viewerStore, "request");
      const schema = mesh_cells_schemas.attribute.vertex.attribute;

      await dataStyleStore.setMeshCellsRemoteVertexAttribute(id, {
        name: "points",
        item: 0,
        minimum: 0,
        maximum: MAXIMUM_RANGE,
        colorMap: "batlow",
      });
      await dataStyleStore.setMeshCellsRemoteVertexAttributeColorMap(id, "oleron");
      await dataStyleStore.setMeshCellsRemoteVertexAttributeRange(
        id,
        MINIMUM_RANGE,
        ALTERNATE_RANGE_MAX,
      );
      await dataStyleStore.setMeshCellsRemoteVertexAttribute(id, {
        name: "points",
        item: 0,
        minimum: MINIMUM_RANGE,
        maximum: ALTERNATE_RANGE_MAX,
        colorMap: "oleron",
      });

      await dataStyleStore.setMeshCellsRemoteVertexAttributeItem(id, 1);
      await dataStyleStore.setMeshCellsRemoteVertexAttribute(id, {
        name: "points",
        item: 1,
        minimum: 0,
        maximum: MAXIMUM_RANGE,
        colorMap: "berlin",
      });

      expect(dataStyleStore.meshCellsRemoteVertexAttributeItem(id)).toBe(1);
      expect(dataStyleStore.meshCellsRemoteVertexAttributeRange(id)).toStrictEqual([
        0,
        MAXIMUM_RANGE,
      ]);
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
      const dataStyleStore = useDataStyleStore("viewer_1");
      await dataStyleStore.setMeshCellsRemoteVertexAttributeItem(id, 0);
      const storedConfig0 = dataStyleStore.meshCellsRemoteVertexAttributeStoredConfig(
        id,
        "points",
        0,
      );
      await dataStyleStore.setMeshCellsRemoteVertexAttribute(id, {
        name: "points",
        item: 0,
        minimum: assertDefined(storedConfig0.minimum, STORED_CONFIG_MESSAGE),
        maximum: assertDefined(storedConfig0.maximum, STORED_CONFIG_MESSAGE),
        colorMap: assertDefined(storedConfig0.colorMap, STORED_CONFIG_MESSAGE),
      });

      expect(dataStyleStore.meshCellsRemoteVertexAttributeItem(id)).toBe(0);
      expect(dataStyleStore.meshCellsRemoteVertexAttributeRange(id)).toStrictEqual([
        MINIMUM_RANGE,
        ALTERNATE_RANGE_MAX,
      ]);
      expect(dataStyleStore.meshCellsRemoteVertexAttributeColorMap(id)).toBe("oleron");
    });

    test("stored configs - select polygon_arround_vertex", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const result = dataStyleStore.setMeshCellsRemoteVertexAttribute(id, {
        name: "polygon_arround_vertex",
        item: 0,
        minimum: 0,
        maximum: MINIMUM_RANGE,
        colorMap: "batlow",
      });

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.meshCellsRemoteVertexAttributeName(id)).toBe("polygon_arround_vertex");
      expect(dataStyleStore.meshCellsRemoteVertexAttributeItem(id)).toBe(0);
      expect(dataStyleStore.meshCellsRemoteVertexAttributeRange(id)).toStrictEqual([
        0,
        MINIMUM_RANGE,
      ]);
      expect(dataStyleStore.meshCellsRemoteVertexAttributeColorMap(id)).toBe("batlow");
    });

    test("stored configs - switch back to points and verify state restoration", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const vertex_attribute = { name: "points", item: 2 };
      const result = dataStyleStore.setMeshCellsRemoteVertexAttribute(id, {
        name: vertex_attribute.name,
        item: vertex_attribute.item,
        minimum: range[0],
        maximum: range[1],
        colorMap: "budaS",
      });

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.meshCellsRemoteVertexAttributeName(id)).toBe(vertex_attribute.name);
      expect(dataStyleStore.meshCellsRemoteVertexAttributeItem(id)).toBe(vertex_attribute.item);
      expect(dataStyleStore.meshCellsRemoteVertexAttributeRange(id)).toStrictEqual(range);
      expect(dataStyleStore.meshCellsRemoteVertexAttributeColorMap(id)).toBe("budaS");
    });
  });
});
