// Third party imports
import { beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import {
  default_vertex_attribute,
  file_name,
  geode_object,
  mesh_polygons_schemas,
  range,
} from "@ogw_tests/integration/helpers/data_style/mesh/polygons";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import { Status } from "@ogw_front/utils/status";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("mesh polygons", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  describe("polygons vertex attribute", () => {
    test("coloring vertex attribute", async () => {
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
      const result = dataStyleStore.setMeshPolygonsRemoteVertexAttribute(id, vertex_attribute);

      expect(result).toBeInstanceOf(Promise);

      await result;
      const schema = mesh_polygons_schemas.attribute.vertex.attribute;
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
      expect(dataStyleStore.meshPolygonsRemoteVertexAttributeName(id)).toBe(vertex_attribute.name);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("stored configs 1 - select attribute points and item 2", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const vertex_attribute = { name: "points", item: 2 };
      await dataStyleStore.setMeshPolygonsRemoteVertexAttributeName(id, vertex_attribute.name);
      await dataStyleStore.setMeshPolygonsRemoteVertexAttributeItem(id, vertex_attribute.item);

      expect(dataStyleStore.meshPolygonsRemoteVertexAttributeName(id)).toBe(vertex_attribute.name);
      expect(dataStyleStore.meshPolygonsRemoteVertexAttributeItem(id)).toBe(vertex_attribute.item);
    });

    test("stored configs 2 - set range and colormap", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      await dataStyleStore.setMeshPolygonsRemoteVertexAttributeRange(id, range[0], range[1]);
      await dataStyleStore.setMeshPolygonsRemoteVertexAttributeColorMap(id, "budaS");

      expect(dataStyleStore.meshPolygonsRemoteVertexAttributeRange(id)).toStrictEqual(range);
      expect(dataStyleStore.meshPolygonsRemoteVertexAttributeColorMap(id)).toBe("budaS");
    });

    test("stored configs 3 - select polygon_arround_vertex", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      await dataStyleStore.setMeshPolygonsRemoteVertexAttributeName(id, "polygon_arround_vertex");
      await dataStyleStore.setMeshPolygonsRemoteVertexAttributeItem(id, 0);

      expect(dataStyleStore.meshPolygonsRemoteVertexAttributeName(id)).toBe(
        "polygon_arround_vertex",
      );
      expect(dataStyleStore.meshPolygonsRemoteVertexAttributeItem(id)).toBe(0);
    });

    test("stored configs 4 - switch back to points and verify restoration", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const vertex_attribute = { name: "points", item: 2 };
      await dataStyleStore.setMeshPolygonsRemoteVertexAttributeName(id, vertex_attribute.name);

      expect(dataStyleStore.meshPolygonsRemoteVertexAttributeName(id)).toBe(vertex_attribute.name);
      expect(dataStyleStore.meshPolygonsRemoteVertexAttributeItem(id)).toBe(vertex_attribute.item);
      expect(dataStyleStore.meshPolygonsRemoteVertexAttributeRange(id)).toStrictEqual(range);
      expect(dataStyleStore.meshPolygonsRemoteVertexAttributeColorMap(id)).toBe("budaS");
    });
  });
});
