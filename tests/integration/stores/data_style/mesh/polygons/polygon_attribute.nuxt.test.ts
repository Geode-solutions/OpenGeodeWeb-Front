// Third party imports
import { beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import {
  default_polygon_attribute,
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

  describe("polygons polygon attribute", () => {
    test("coloring polygon attribute", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const spy = vi.spyOn(viewerStore, "request");
      const polygon_attribute = {
        name: default_polygon_attribute.name,
        item: default_polygon_attribute.item,
        minimum: range[0],
        maximum: range[1],
        colorMap: "batlow",
      };
      const result = dataStyleStore.setMeshPolygonsRemotePolygonAttribute(id, polygon_attribute);

      expect(result).toBeInstanceOf(Promise);

      await result;
      const schema = mesh_polygons_schemas.attribute.polygon.attribute;
      const points = getRGBPointsFromPreset(polygon_attribute.colorMap);
      const params = {
        viewer_id: "viewer_1",
        id,
        name: polygon_attribute.name,
        item: polygon_attribute.item,
        points,
        minimum: polygon_attribute.minimum,
        maximum: polygon_attribute.maximum,
        no_data_color: DEFAULT_NO_DATA_COLOR,
      };

      expect(spy).toHaveBeenCalledWith({ schema, params });
      expect(dataStyleStore.meshPolygonsRemotePolygonAttributeName(id)).toBe(
        polygon_attribute.name,
      );
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("stored configs 1 - select attribute test_attribute and item 2", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const polygon_attribute = { name: "test_attribute", item: 2 };
      await dataStyleStore.setMeshPolygonsRemotePolygonAttributeName(id, polygon_attribute.name);
      await dataStyleStore.setMeshPolygonsRemotePolygonAttributeItem(id, polygon_attribute.item);

      expect(dataStyleStore.meshPolygonsRemotePolygonAttributeName(id)).toBe(
        polygon_attribute.name,
      );
      expect(dataStyleStore.meshPolygonsRemotePolygonAttributeItem(id)).toBe(
        polygon_attribute.item,
      );
    });

    test("stored configs 2 - set range and colormap", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      await dataStyleStore.setMeshPolygonsRemotePolygonAttributeRange(id, range[0], range[1]);
      await dataStyleStore.setMeshPolygonsRemotePolygonAttributeColorMap(id, "budaS");

      expect(dataStyleStore.meshPolygonsRemotePolygonAttributeRange(id)).toStrictEqual(range);
      expect(dataStyleStore.meshPolygonsRemotePolygonAttributeColorMap(id)).toBe("budaS");
    });

    test("stored configs 3 - select dummy_attribute", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      await dataStyleStore.setMeshPolygonsRemotePolygonAttributeName(id, "dummy_attribute");
      await dataStyleStore.setMeshPolygonsRemotePolygonAttributeItem(id, 0);

      expect(dataStyleStore.meshPolygonsRemotePolygonAttributeName(id)).toBe("dummy_attribute");
      expect(dataStyleStore.meshPolygonsRemotePolygonAttributeItem(id)).toBe(0);
    });

    test("stored configs 4 - switch back to test_attribute and verify restoration", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const polygon_attribute = { name: "test_attribute", item: 2 };
      await dataStyleStore.setMeshPolygonsRemotePolygonAttributeName(id, polygon_attribute.name);

      expect(dataStyleStore.meshPolygonsRemotePolygonAttributeName(id)).toBe(
        polygon_attribute.name,
      );
      expect(dataStyleStore.meshPolygonsRemotePolygonAttributeItem(id)).toBe(
        polygon_attribute.item,
      );
      expect(dataStyleStore.meshPolygonsRemotePolygonAttributeRange(id)).toStrictEqual(range);
      expect(dataStyleStore.meshPolygonsRemotePolygonAttributeColorMap(id)).toBe("budaS");
    });
  });
});
