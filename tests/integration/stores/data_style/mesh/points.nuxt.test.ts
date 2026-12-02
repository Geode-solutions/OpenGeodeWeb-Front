// Third party imports
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import { Status } from "@ogw_front/utils/status";
import { cleanupBackend } from "@ogw_server/utils/cleanup";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const mesh_points_schemas = viewer_schemas.opengeodeweb_viewer.mesh.points;
const file_name = "test.og_edc2d";
const geode_object = "EdgedCurve2D";
const MINIMUM_RANGE = 10;
const MAXIMUM_RANGE = 20;
const range: [number, number] = [MINIMUM_RANGE, MAXIMUM_RANGE];
const default_vertex_attribute = { name: "points", item: 0, range };

let id = "";
let projectFolderPath = "";

describe("mesh points", () => {
  beforeAll(async () => {
    ({ id, projectFolderPath } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  afterAll(async () => {
    await cleanupBackend(projectFolderPath);
  });

  describe("points visibility", () => {
    test("visibility true", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const visibility = true;
      const spy = vi.spyOn(viewerStore, "request");
      const result = dataStyleStore.setMeshPointsVisibility(id, visibility);

      expect(result).toBeInstanceOf(Promise);

      await result;
      const schema = mesh_points_schemas.visibility;
      const params = { viewer_id: "viewer_1", id, visibility };

      expect(spy).toHaveBeenCalledWith(
        { schema, params },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(dataStyleStore.meshPointsVisibility(id)).toBe(visibility);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });
  });

  describe("points color", () => {
    test("color red", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const color = { red: 255, green: 0, blue: 0, alpha: 1 };
      const spy = vi.spyOn(viewerStore, "request");
      const result = dataStyleStore.setMeshPointsColor(id, color);

      expect(result).toBeInstanceOf(Promise);

      await result;
      const schema = mesh_points_schemas.color;
      const params = { viewer_id: "viewer_1", id, color };

      expect(spy).toHaveBeenCalledWith(
        { schema, params },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(dataStyleStore.meshPointsColor(id)).toStrictEqual(color);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });
  });

  describe("points active coloring", () => {
    test("coloring color", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const coloringName = "constant";
      const result = dataStyleStore.setMeshPointsActiveColoring(id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.meshPointsActiveColoring(id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("coloring vertex", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      await dataStyleStore.setMeshPointsVertexAttributeName(id, default_vertex_attribute.name);
      const coloringName = "vertex";
      const result = dataStyleStore.setMeshPointsActiveColoring(id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.meshPointsActiveColoring(id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });
  });

  describe("points size", () => {
    test("size 20", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const size = 20;
      const spy = vi.spyOn(viewerStore, "request");
      const result = dataStyleStore.setMeshPointsSize(id, size);

      expect(result).toBeInstanceOf(Promise);

      await result;
      const schema = mesh_points_schemas.size;
      const params = { viewer_id: "viewer_1", id, size };

      expect(spy).toHaveBeenCalledWith(
        { schema, params },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(dataStyleStore.meshPointsSize(id)).toBe(size);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });
  });

  describe("points vertex attribute", () => {
    test("vertex attribute", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();

      const spy = vi.spyOn(viewerStore, "request");
      const vertex_attribute = {
        name: default_vertex_attribute.name,
        item: default_vertex_attribute.item,
        minimum: range[0],
        maximum: range[1],
        colorMap: "batlow",
      };
      await dataStyleStore.setMeshPointsVertexAttribute(id, vertex_attribute);
      const schema = mesh_points_schemas.attribute.vertex.attribute;
      const points = getRGBPointsFromPreset(vertex_attribute.colorMap);
      const params = {
        viewer_id: "viewer_1",
        id,
        name: vertex_attribute.name,
        item: vertex_attribute.item,
        points,
        minimum: vertex_attribute.minimum,
        maximum: vertex_attribute.maximum,
        no_data_color: DEFAULT_NO_DATA_COLOR,
      };

      expect(spy).toHaveBeenCalledWith({ schema, params });
      expect(dataStyleStore.meshPointsVertexAttributeName(id)).toBe(vertex_attribute.name);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("stored configs 1 - select attribute points and item 2", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const vertex_attribute = { name: "points", item: 2 };
      await dataStyleStore.setMeshPointsVertexAttributeName(id, vertex_attribute.name);
      await dataStyleStore.setMeshPointsVertexAttributeItem(id, vertex_attribute.item);

      expect(dataStyleStore.meshPointsVertexAttributeName(id)).toBe(vertex_attribute.name);
      expect(dataStyleStore.meshPointsVertexAttributeItem(id)).toBe(vertex_attribute.item);
    });

    test("stored configs 2 - set range and colormap", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      await dataStyleStore.setMeshPointsVertexAttributeRange(id, range[0], range[1]);
      await dataStyleStore.setMeshPointsVertexAttributeColorMap(id, "budaS");

      expect(dataStyleStore.meshPointsVertexAttributeRange(id)).toStrictEqual(range);
      expect(dataStyleStore.meshPointsVertexAttributeColorMap(id)).toBe("budaS");
    });

    test("stored configs 3 - select unique_vertices", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      await dataStyleStore.setMeshPointsVertexAttributeName(id, "unique_vertices");
      await dataStyleStore.setMeshPointsVertexAttributeItem(id, 0);

      expect(dataStyleStore.meshPointsVertexAttributeName(id)).toBe("unique_vertices");
      expect(dataStyleStore.meshPointsVertexAttributeItem(id)).toBe(0);
    });

    test("stored configs 4 - switch back to points and verify restoration", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const vertex_attribute = { name: "points", item: 2 };
      await dataStyleStore.setMeshPointsVertexAttributeName(id, vertex_attribute.name);

      expect(dataStyleStore.meshPointsVertexAttributeName(id)).toBe(vertex_attribute.name);
      expect(dataStyleStore.meshPointsVertexAttributeItem(id)).toBe(vertex_attribute.item);
      expect(dataStyleStore.meshPointsVertexAttributeRange(id)).toStrictEqual(range);
      expect(dataStyleStore.meshPointsVertexAttributeColorMap(id)).toBe("budaS");
    });
  });

  test("points apply default style", async () => {
    const dataStyleStore = useDataStyleStore("viewer_1");
    const viewerStore = useViewerStore();
    const result = dataStyleStore.applyMeshPointsStyle(id);

    expect(result).toBeInstanceOf(Promise);

    await result;

    expect(viewerStore.status).toBe(Status.CONNECTED);
  });
});
