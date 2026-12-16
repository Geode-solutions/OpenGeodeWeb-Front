// Third party imports
import { beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import {
  default_edge_attribute,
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
    describe("edges edge attribute", () => {
      test("coloring edge attribute", async () => {
        const dataStyleStore = useDataStyleStore("viewer_1");
        const viewerStore = useViewerStore();

        const spy = vi.spyOn(viewerStore, "request");
        const edge_attribute = {
          name: default_edge_attribute.name,
          item: default_edge_attribute.item,
          minimum: range[0],
          maximum: range[1],
          colorMap: "batlow",
        };
        await dataStyleStore.setMeshEdgesRemoteEdgeAttribute(id, edge_attribute);
        const schema = mesh_edges_schemas.attribute.edge.attribute;
        const points = getRGBPointsFromPreset(edge_attribute.colorMap);
        const params = {
          viewer_id: "viewer_1",
          id,
          name: edge_attribute.name,
          item: edge_attribute.item,
          points,
          minimum: edge_attribute.minimum,
          maximum: edge_attribute.maximum,
          no_data_color: DEFAULT_NO_DATA_COLOR,
        };

        expect(spy).toHaveBeenCalledWith({ schema, params });
        expect(dataStyleStore.meshEdgesRemoteEdgeAttributeName(id)).toBe(edge_attribute.name);
        expect(viewerStore.status).toBe(Status.CONNECTED);
      });

      test("stored configs 1 - select attribute edges and item 2", async () => {
        const dataStyleStore = useDataStyleStore("viewer_1");
        const edge_attribute = { name: "edges", item: 2 };
        await dataStyleStore.setMeshEdgesRemoteEdgeAttributeName(id, edge_attribute.name);
        await dataStyleStore.setMeshEdgesRemoteEdgeAttributeItem(id, edge_attribute.item);

        expect(dataStyleStore.meshEdgesRemoteEdgeAttributeName(id)).toBe(edge_attribute.name);
        expect(dataStyleStore.meshEdgesRemoteEdgeAttributeItem(id)).toBe(edge_attribute.item);
      });

      test("stored configs 2 - set range and colormap", async () => {
        const dataStyleStore = useDataStyleStore("viewer_1");
        await dataStyleStore.setMeshEdgesRemoteEdgeAttributeRange(id, range[0], range[1]);
        await dataStyleStore.setMeshEdgesRemoteEdgeAttributeColorMap(id, "budaS");

        expect(dataStyleStore.meshEdgesRemoteEdgeAttributeRange(id)).toStrictEqual(range);
        expect(dataStyleStore.meshEdgesRemoteEdgeAttributeColorMap(id)).toBe("budaS");
      });

      test("stored configs 3 - select cycle_id", async () => {
        const dataStyleStore = useDataStyleStore("viewer_1");
        await dataStyleStore.setMeshEdgesRemoteEdgeAttributeName(id, "cycle_id");
        await dataStyleStore.setMeshEdgesRemoteEdgeAttributeItem(id, 0);

        expect(dataStyleStore.meshEdgesRemoteEdgeAttributeName(id)).toBe("cycle_id");
        expect(dataStyleStore.meshEdgesRemoteEdgeAttributeItem(id)).toBe(0);
      });

      test("stored configs 4 - switch back to edges and verify restoration", async () => {
        const dataStyleStore = useDataStyleStore("viewer_1");
        const edge_attribute = { name: "edges", item: 2 };
        await dataStyleStore.setMeshEdgesRemoteEdgeAttributeName(id, edge_attribute.name);

        expect(dataStyleStore.meshEdgesRemoteEdgeAttributeName(id)).toBe(edge_attribute.name);
        expect(dataStyleStore.meshEdgesRemoteEdgeAttributeItem(id)).toBe(edge_attribute.item);
        expect(dataStyleStore.meshEdgesRemoteEdgeAttributeRange(id)).toStrictEqual(range);
        expect(dataStyleStore.meshEdgesRemoteEdgeAttributeColorMap(id)).toBe("budaS");
      });
    });
  });
});
