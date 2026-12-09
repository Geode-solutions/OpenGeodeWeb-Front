// Third party imports
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { assertDefined, assertNonEmpty } from "@ogw_tests/utils";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import { Status } from "@ogw_front/utils/status";
import { cleanupBackend } from "@ogw_server/utils/cleanup";
import { sleep } from "@ogw_tests/integration/helpers/timing";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const model_blocks_schemas = viewer_schemas.opengeodeweb_viewer.model.blocks;
const file_name = "test.og_brep";
const geode_object = "BRep";
const SLEEP_MS = 200;
const MINIMUM_RANGE = 10;
const MAXIMUM_RANGE = 20;

let id = "";
let projectFolderPath = "";

describe("model blocks vertex attribute", () => {
  beforeAll(async () => {
    ({ id, projectFolderPath } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  afterAll(async () => {
    await cleanupBackend(projectFolderPath);
  });

  describe("blocks vertex attribute", () => {
    test("coloring vertex attribute — no request until range+colormap set", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      await dataStyleStore.setModelBlocksVertexAttributeName(id, blockIds, "points");
      await sleep(SLEEP_MS);

      // No request sent yet since minimum/maximum/colorMap are still undefined
      expect(spy).not.toHaveBeenCalled();

      for (const block_id of blockIds) {
        expect(dataStyleStore.modelBlocksVertexAttributeName(id, block_id)).toBe("points");
      }

      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("coloring vertex attribute — request sent when all params defined", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const block_viewer_ids = await dataStore.getMeshComponentsViewerIds(id, blockIds);
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      await dataStyleStore.setModelBlocksVertexAttributeName(id, blockIds, "points");
      await dataStyleStore.setModelBlocksVertexAttributeRange(
        id,
        blockIds,
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      );
      await dataStyleStore.setModelBlocksVertexAttributeColorMap(id, blockIds, "budaS");
      await sleep(SLEEP_MS);
      const lastCall = assertDefined(spy.mock.calls.at(-1));

      expect(lastCall[0].schema).toStrictEqual(model_blocks_schemas.attribute.vertex.attribute);
      expect(lastCall[0].params).toStrictEqual(
        expect.objectContaining({
          id,
          block_ids: block_viewer_ids,
          name: "points",
          item: 0,
          minimum: MINIMUM_RANGE,
          maximum: MAXIMUM_RANGE,
          no_data_color: DEFAULT_NO_DATA_COLOR,
        }),
      );
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("stored configs 1 - select attribute points and item 2", async () => {
      const dataStyleStore = useDataStyleStore();
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const block_id = assertDefined(blockIds[0]);
      await dataStyleStore.setModelBlocksVertexAttributeName(id, blockIds, "points");
      await dataStyleStore.setModelBlocksVertexAttributeItem(id, blockIds, 2);

      expect(dataStyleStore.modelBlocksVertexAttributeName(id, block_id)).toBe("points");
      expect(dataStyleStore.modelBlocksVertexAttributeItem(id, block_id)).toBe(2);
    });

    test("stored configs 2 - set range and colormap", async () => {
      const dataStyleStore = useDataStyleStore();
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const block_id = assertDefined(blockIds[0]);
      await dataStyleStore.setModelBlocksVertexAttributeRange(
        id,
        blockIds,
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      );
      await dataStyleStore.setModelBlocksVertexAttributeColorMap(id, blockIds, "budaS");
      await sleep(SLEEP_MS);

      expect(dataStyleStore.modelBlocksVertexAttributeRange(id, block_id)).toStrictEqual([
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      ]);
      expect(dataStyleStore.modelBlocksVertexAttributeColorMap(id, block_id)).toBe("budaS");
    });

    test("stored configs 3 - select unique_vertices", async () => {
      const dataStyleStore = useDataStyleStore();
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const block_id = assertDefined(blockIds[0]);
      await dataStyleStore.setModelBlocksVertexAttributeName(id, blockIds, "unique_vertices");
      await dataStyleStore.setModelBlocksVertexAttributeItem(id, blockIds, 0);

      expect(dataStyleStore.modelBlocksVertexAttributeName(id, block_id)).toBe("unique_vertices");
      expect(dataStyleStore.modelBlocksVertexAttributeItem(id, block_id)).toBe(0);
    });

    test("stored configs 4 - switch back to points and verify restoration", async () => {
      const dataStyleStore = useDataStyleStore();
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const block_id = assertDefined(blockIds[0]);
      await dataStyleStore.setModelBlocksVertexAttributeName(id, blockIds, "points");

      expect(dataStyleStore.modelBlocksVertexAttributeName(id, block_id)).toBe("points");
      expect(dataStyleStore.modelBlocksVertexAttributeItem(id, block_id)).toBe(2);
      expect(dataStyleStore.modelBlocksVertexAttributeRange(id, block_id)).toStrictEqual([
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      ]);
      expect(dataStyleStore.modelBlocksVertexAttributeColorMap(id, block_id)).toBe("budaS");
    });
  });
});
