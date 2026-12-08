// Third party imports
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import { Status } from "@ogw_front/utils/status";
import { assertNonEmpty } from "@ogw_tests/utils";
import { cleanupBackend } from "@ogw_server/utils/cleanup";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const model_blocks_edges_schemas = viewer_schemas.opengeodeweb_viewer.model.blocks.edges;
const file_name = "test.og_brep";
const geode_object = "BRep";
const SLEEP_MS = 200;
const EDGES_WIDTH = 5;
const MINIMUM_RANGE = 10;
const MAXIMUM_RANGE = 20;
const TEST_TIMEOUT_MS = 15_000;

async function sleep(milliseconds: number): Promise<void> {
  // oxlint-disable-next-line promise/avoid-new
  await new Promise<void>((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

function firstElement<Item>(array: readonly Item[]): Item {
  const [element] = array;
  if (element === undefined) {
    throw new Error("Expected array to contain at least one element");
  }
  return element;
}

let id = "";
let projectFolderPath = "";

describe("model blocks edges", () => {
  beforeAll(async () => {
    ({ id, projectFolderPath } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  afterAll(async () => {
    await cleanupBackend(projectFolderPath);
  });

  test(
    "blocks edges visibility and width",
    async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const block_geode_ids = await dataStore.getBlocksGeodeIds(id);
      const block_ids = await dataStore.getMeshComponentsBlockIds(id, block_geode_ids);
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      await dataStyleStore.setModelBlocksEdgesVisibility(id, block_geode_ids, true);
      await dataStyleStore.setModelBlocksEdgesWidth(id, block_geode_ids, EDGES_WIDTH);
      await sleep(SLEEP_MS);

      expect(spy).toHaveBeenCalledWith(
        {
          schema: model_blocks_edges_schemas.visibility,
          params: { viewer_id: "viewer_1", id, block_ids, visibility: true },
        },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(spy).toHaveBeenCalledWith(
        {
          schema: model_blocks_edges_schemas.width,
          params: { viewer_id: "viewer_1", id, block_ids, width: EDGES_WIDTH },
        },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );

      for (const block_geode_id of block_geode_ids) {
        expect(dataStyleStore.modelBlockEdgesVisibility(id, block_geode_id)).toBe(true);
        expect(dataStyleStore.modelBlockEdgesWidth(id, block_geode_id)).toBe(EDGES_WIDTH);
      }

      expect(viewerStore.status).toBe(Status.CONNECTED);
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "single block edges color with opacity",
    async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const block_geode_id = firstElement(await dataStore.getBlocksGeodeIds(id));
      const block_ids = await dataStore.getMeshComponentsBlockIds(id, [block_geode_id]);
      const color = { red: 255, green: 0, blue: 0, alpha: 0.5 };
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      await dataStyleStore.setModelBlocksEdgesColor(id, [block_geode_id], color);
      await sleep(SLEEP_MS);

      expect(spy).toHaveBeenCalledWith(
        {
          schema: model_blocks_edges_schemas.color,
          params: { viewer_id: "viewer_1", id, block_ids, color },
        },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(dataStyleStore.modelBlockEdgesColor(id, block_geode_id)).toStrictEqual(color);
      expect(dataStyleStore.modelBlockEdgesActiveColoring(id, block_geode_id)).toBe("constant");
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "blocks edges vertex attribute",
    async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const blockGeodeIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const block_ids = await dataStore.getMeshComponentsBlockIds(id, blockGeodeIds);
      const name = "points";
      const colorMap = "batlow";
      await dataStyleStore.setModelBlocksEdgesVertexAttributeName(id, blockGeodeIds, name);
      await dataStyleStore.setModelBlocksEdgesVertexAttributeColorMap(id, blockGeodeIds, colorMap);
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      await dataStyleStore.setModelBlocksEdgesVertexAttributeRange(
        id,
        blockGeodeIds,
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      );
      await sleep(SLEEP_MS);
      const params = {
        viewer_id: "viewer_1",
        id,
        block_ids,
        name,
        item: 0,
        points: [...getRGBPointsFromPreset(colorMap)],
        minimum: MINIMUM_RANGE,
        maximum: MAXIMUM_RANGE,
        no_data_color: DEFAULT_NO_DATA_COLOR,
      };

      expect(spy).toHaveBeenCalledWith(
        { schema: model_blocks_edges_schemas.attribute.vertex.attribute, params },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );

      const block_geode_id = firstElement(blockGeodeIds);

      expect(dataStyleStore.modelBlockEdgesActiveColoring(id, block_geode_id)).toBe("vertex");
      expect(dataStyleStore.modelBlockEdgesVertexAttributeName(id, block_geode_id)).toBe(name);
    },
    TEST_TIMEOUT_MS,
  );
});
