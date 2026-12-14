// Third party imports
import { beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import {
  default_polyhedron_attribute,
  file_name,
  geode_object,
  mesh_polyhedra_schemas,
  range,
} from "@ogw_tests/integration/helpers/data_style/mesh/polyhedra";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import { Status } from "@ogw_front/utils/status";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("mesh polyhedra", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  describe("polyhedra polyhedron attribute", () => {
    test("polyhedra polyhedron attribute", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();

      const spy = vi.spyOn(viewerStore, "request");
      const polyhedron_attribute = {
        name: default_polyhedron_attribute.name,
        item: default_polyhedron_attribute.item,
        minimum: range[0],
        maximum: range[1],
        colorMap: "batlow",
      };
      await dataStyleStore.setMeshPolyhedraRemotePolyhedronAttribute(id, polyhedron_attribute);
      const schema = mesh_polyhedra_schemas.attribute.polyhedron.attribute;
      const points = getRGBPointsFromPreset(polyhedron_attribute.colorMap);
      const params = {
        viewer_id: "viewer_1",
        id,
        name: polyhedron_attribute.name,
        item: polyhedron_attribute.item,
        points,
        minimum: polyhedron_attribute.minimum,
        maximum: polyhedron_attribute.maximum,
        no_data_color: DEFAULT_NO_DATA_COLOR,
      };

      expect(spy).toHaveBeenCalledWith({ schema, params });
      expect(dataStyleStore.meshPolyhedraRemotePolyhedronAttributeName(id)).toBe(
        polyhedron_attribute.name,
      );
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("stored configs 1 - select attribute tetrahedron_vertices and item 2", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const polyhedron_attribute = { name: "tetrahedron_vertices", item: 2 };
      await dataStyleStore.setMeshPolyhedraRemotePolyhedronAttributeName(
        id,
        polyhedron_attribute.name,
      );
      await dataStyleStore.setMeshPolyhedraRemotePolyhedronAttributeItem(
        id,
        polyhedron_attribute.item,
      );

      expect(dataStyleStore.meshPolyhedraRemotePolyhedronAttributeName(id)).toBe(
        polyhedron_attribute.name,
      );
      expect(dataStyleStore.meshPolyhedraRemotePolyhedronAttributeItem(id)).toBe(
        polyhedron_attribute.item,
      );
    });

    test("stored configs 2 - set range and colormap", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      await dataStyleStore.setMeshPolyhedraRemotePolyhedronAttributeRange(id, range[0], range[1]);
      await dataStyleStore.setMeshPolyhedraRemotePolyhedronAttributeColorMap(id, "budaS");

      expect(dataStyleStore.meshPolyhedraRemotePolyhedronAttributeRange(id)).toStrictEqual(range);
      expect(dataStyleStore.meshPolyhedraRemotePolyhedronAttributeColorMap(id)).toBe("budaS");
    });

    test("stored configs 3 - select tetrahedron_adjacents", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      await dataStyleStore.setMeshPolyhedraRemotePolyhedronAttributeName(
        id,
        "tetrahedron_adjacents",
      );
      await dataStyleStore.setMeshPolyhedraRemotePolyhedronAttributeItem(id, 0);

      expect(dataStyleStore.meshPolyhedraRemotePolyhedronAttributeName(id)).toBe(
        "tetrahedron_adjacents",
      );
      expect(dataStyleStore.meshPolyhedraRemotePolyhedronAttributeItem(id)).toBe(0);
    });

    test("stored configs 4 - switch back to tetrahedron_vertices and verify restoration", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const polyhedron_attribute = { name: "tetrahedron_vertices", item: 2 };
      await dataStyleStore.setMeshPolyhedraRemotePolyhedronAttributeName(
        id,
        polyhedron_attribute.name,
      );

      expect(dataStyleStore.meshPolyhedraRemotePolyhedronAttributeName(id)).toBe(
        polyhedron_attribute.name,
      );
      expect(dataStyleStore.meshPolyhedraRemotePolyhedronAttributeItem(id)).toBe(
        polyhedron_attribute.item,
      );
      expect(dataStyleStore.meshPolyhedraRemotePolyhedronAttributeRange(id)).toStrictEqual(range);
      expect(dataStyleStore.meshPolyhedraRemotePolyhedronAttributeColorMap(id)).toBe("budaS");
    });
  });
});
