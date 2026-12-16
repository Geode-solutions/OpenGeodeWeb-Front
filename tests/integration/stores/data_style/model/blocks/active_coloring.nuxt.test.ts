// Third party imports
import { beforeAll, describe, expect, test } from "vitest";

// Local imports
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { file_name, geode_object } from "@ogw_tests/integration/helpers/data_style/model/common";
import { Status } from "@ogw_front/utils/status";
import { assertDefined } from "@ogw_tests/utils";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("model blocks", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  describe("block component active coloring", () => {
    test("coloring color", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const block_ids = await dataStore.getBlocksGeodeIds(id);
      const block_id = assertDefined(block_ids[0]);
      const coloringName = "constant";
      const result = dataStyleStore.setModelComponentRemoteActiveColoring(
        id,
        block_id,
        coloringName,
      );

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.modelBlockRemoteActiveColoring(id, block_id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("coloring vertex", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const block_ids = await dataStore.getBlocksGeodeIds(id);
      const block_id = assertDefined(block_ids[0]);
      await dataStyleStore.setModelBlocksRemoteVertexAttributeName(id, [block_id], "points");
      const coloringName = "vertex";
      const result = dataStyleStore.setModelComponentRemoteActiveColoring(
        id,
        block_id,
        coloringName,
      );

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.modelBlockRemoteActiveColoring(id, block_id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("coloring polyhedron", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const block_ids = await dataStore.getBlocksGeodeIds(id);
      const block_id = assertDefined(block_ids[0]);
      await dataStyleStore.setModelBlocksRemotePolyhedronAttributeName(
        id,
        [block_id],
        "test_attribute",
      );
      const coloringName = "polyhedron";
      const result = dataStyleStore.setModelComponentRemoteActiveColoring(
        id,
        block_id,
        coloringName,
      );

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.modelBlockRemoteActiveColoring(id, block_id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });
  });
});
