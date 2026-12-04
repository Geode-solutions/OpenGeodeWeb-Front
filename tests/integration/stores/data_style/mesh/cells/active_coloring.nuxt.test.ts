// Third party imports
import { afterAll, beforeAll, describe, expect, test } from "vitest";

// Local imports
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import {
  default_cell_attribute,
  default_vertex_attribute,
  file_name,
  geode_object,
} from "@ogw_tests/integration/helpers/data_style/mesh/cells";
import { Status } from "@ogw_front/utils/status";
import { cleanupBackend } from "@ogw_server/utils/cleanup";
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

  describe("cells active coloring", () => {
    test("coloring color", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const coloringName = "constant";
      const result = dataStyleStore.setMeshCellsActiveColoring(id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.meshCellsActiveColoring(id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("coloring vertex", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      await dataStyleStore.setMeshCellsVertexAttribute(id, {
        name: default_vertex_attribute.name,
        item: default_vertex_attribute.item,
        minimum: default_vertex_attribute.range[0],
        maximum: default_vertex_attribute.range[1],
        colorMap: "batlow",
      });
      const coloringName = "vertex";
      const result = dataStyleStore.setMeshCellsActiveColoring(id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.meshCellsActiveColoring(id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("coloring cell", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      await dataStyleStore.setMeshCellsCellAttributeName(id, default_cell_attribute.name);
      const coloringName = "cell";
      const result = dataStyleStore.setMeshCellsActiveColoring(id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.meshCellsActiveColoring(id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });
  });
});
