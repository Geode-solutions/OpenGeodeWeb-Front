// Third party imports
import { beforeAll, describe, expect, test } from "vitest";

// Local imports
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import {
  default_polyhedron_attribute,
  default_vertex_attribute,
  file_name,
  geode_object,
} from "@ogw_tests/integration/helpers/data_style/mesh/polyhedra";
import { Status } from "@ogw_front/utils/status";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("mesh polyhedra", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  describe("polyhedra", () => {
    test("coloring color", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const coloringName = "constant";
      const result = dataStyleStore.setMeshPolyhedraActiveColoring(id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.meshPolyhedraActiveColoring(id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("coloring vertex", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      await dataStyleStore.setMeshPolyhedraVertexAttributeName(id, default_vertex_attribute.name);
      const coloringName = "vertex";
      const result = dataStyleStore.setMeshPolyhedraActiveColoring(id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.meshPolyhedraActiveColoring(id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("coloring polyhedron", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      await dataStyleStore.setMeshPolyhedraPolyhedronAttributeName(
        id,
        default_polyhedron_attribute.name,
      );
      const coloringName = "polyhedron";
      const result = dataStyleStore.setMeshPolyhedraActiveColoring(id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.meshPolyhedraActiveColoring(id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });
  });
});
