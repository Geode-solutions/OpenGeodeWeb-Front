// Third party imports
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import {
  default_vertex_attribute,
  file_name,
  geode_object,
  mesh_points_schemas,
  range,
} from "@ogw_tests/integration/helpers/data_style/mesh/cells";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import { Status } from "@ogw_front/utils/status";
import { cleanupBackend } from "@ogw_server/utils/cleanup";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";
let projectFolderPath = "";

describe("mesh cells", () => {
  beforeAll(async () => {
    id = "";
    projectFolderPath = "";
    ({ id, projectFolderPath } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  afterAll(async () => {
    await cleanupBackend(projectFolderPath);
  });

  describe("points vertex attribute", () => {
    test("points vertex attribute", async () => {
      const dataStyleStore = useDataStyleStore();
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
      const params = {
        id,
        name: vertex_attribute.name,
        item: vertex_attribute.item,
        points: getRGBPointsFromPreset(vertex_attribute.colorMap),
        minimum: vertex_attribute.minimum,
        maximum: vertex_attribute.maximum,
        no_data_color: DEFAULT_NO_DATA_COLOR,
      };

      expect(spy).toHaveBeenCalledWith({
        schema: mesh_points_schemas.attribute.vertex.attribute,
        params,
      });
      expect(dataStyleStore.meshPointsVertexAttributeName(id)).toBe(vertex_attribute.name);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });
  });
});
