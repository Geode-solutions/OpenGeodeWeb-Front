// Third party imports
import { beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import {
  default_vertex_attribute,
  file_name,
  geode_object,
  mesh_edges_schemas,
  range,
} from "@ogw_tests/integration/helpers/data_style/mesh/edges";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import { Status } from "@ogw_front/utils/status";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("mesh edges", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  describe("edges", () => {
    describe("edges vertex attribute", () => {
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
        await dataStyleStore.setMeshEdgesRemoteVertexAttribute(id, vertex_attribute);
        const schema = mesh_edges_schemas.attribute.vertex.attribute;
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
        expect(dataStyleStore.meshEdgesRemoteVertexAttributeName(id)).toBe(vertex_attribute.name);
        expect(viewerStore.status).toBe(Status.CONNECTED);
      });

      test("stored configs 1 - select attribute points and item 2", async () => {
        const dataStyleStore = useDataStyleStore("viewer_1");
        const vertex_attribute = { name: "points", item: 2 };
        await dataStyleStore.setMeshEdgesRemoteVertexAttributeName(id, vertex_attribute.name);
        await dataStyleStore.setMeshEdgesRemoteVertexAttributeItem(id, vertex_attribute.item);

        expect(dataStyleStore.meshEdgesRemoteVertexAttributeName(id)).toBe(vertex_attribute.name);
        expect(dataStyleStore.meshEdgesRemoteVertexAttributeItem(id)).toBe(vertex_attribute.item);
      });

      test("stored configs 2 - set range and colormap", async () => {
        const dataStyleStore = useDataStyleStore("viewer_1");
        await dataStyleStore.setMeshEdgesRemoteVertexAttributeRange(id, range[0], range[1]);
        await dataStyleStore.setMeshEdgesRemoteVertexAttributeColorMap(id, "budaS");

        expect(dataStyleStore.meshEdgesRemoteVertexAttributeRange(id)).toStrictEqual(range);
        expect(dataStyleStore.meshEdgesRemoteVertexAttributeColorMap(id)).toBe("budaS");
      });

      test("stored configs 3 - select edges_around_vertex", async () => {
        const dataStyleStore = useDataStyleStore("viewer_1");
        await dataStyleStore.setMeshEdgesRemoteVertexAttributeName(id, "edges_around_vertex");
        await dataStyleStore.setMeshEdgesRemoteVertexAttributeItem(id, 0);

        expect(dataStyleStore.meshEdgesRemoteVertexAttributeName(id)).toBe("edges_around_vertex");
        expect(dataStyleStore.meshEdgesRemoteVertexAttributeItem(id)).toBe(0);
      });

      test("stored configs 4 - switch back to points and verify restoration", async () => {
        const dataStyleStore = useDataStyleStore("viewer_1");
        const vertex_attribute = { name: "points", item: 2 };
        await dataStyleStore.setMeshEdgesRemoteVertexAttributeName(id, vertex_attribute.name);

        expect(dataStyleStore.meshEdgesRemoteVertexAttributeName(id)).toBe(vertex_attribute.name);
        expect(dataStyleStore.meshEdgesRemoteVertexAttributeItem(id)).toBe(vertex_attribute.item);
        expect(dataStyleStore.meshEdgesRemoteVertexAttributeRange(id)).toStrictEqual(range);
        expect(dataStyleStore.meshEdgesRemoteVertexAttributeColorMap(id)).toBe("budaS");
      });
    });
  });
});
