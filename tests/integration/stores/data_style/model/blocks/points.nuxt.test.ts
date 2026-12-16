// Third party imports
import { beforeAll, describe, expect, test, vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import {
  MAXIMUM_RANGE,
  MINIMUM_RANGE,
  SLEEP_MS,
  TEST_TIMEOUT_MS,
  file_name,
  geode_object,
} from "@ogw_tests/integration/helpers/data_style/model/common";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import { Status } from "@ogw_front/utils/status";
import { assertNonEmpty } from "@ogw_tests/utils";
import { firstElement } from "@ogw_tests/integration/helpers/arrays";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { sleep } from "@ogw_tests/integration/helpers/timing";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const model_blocks_points_schemas = viewer_schemas.opengeodeweb_viewer.model.blocks.points;
const POINTS_SIZE = 8;

let id = "";

describe("model blocks points", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  test(
    "blocks points visibility and size",
    async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const block_geode_ids = await dataStore.getBlocksGeodeIds(id);
      const block_ids = await dataStore.getMeshComponentsBlockIds(id, block_geode_ids);
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      await dataStyleStore.setModelBlocksPointsRemoteVisibility(id, block_geode_ids, true);
      await dataStyleStore.setModelBlocksPointsRemoteSize(id, block_geode_ids, POINTS_SIZE);
      await sleep(SLEEP_MS);

      expect(spy).toHaveBeenCalledWith(
        {
          schema: model_blocks_points_schemas.visibility,
          params: { viewer_id: "viewer_1", id, block_ids, visibility: true },
        },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(spy).toHaveBeenCalledWith(
        {
          schema: model_blocks_points_schemas.size,
          params: { viewer_id: "viewer_1", id, block_ids, size: POINTS_SIZE },
        },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );

      for (const block_geode_id of block_geode_ids) {
        expect(dataStyleStore.modelBlockPointsRemoteVisibility(id, block_geode_id)).toBe(true);
        expect(dataStyleStore.modelBlockPointsRemoteSize(id, block_geode_id)).toBe(POINTS_SIZE);
      }

      expect(viewerStore.status).toBe(Status.CONNECTED);
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "single block points color with opacity",
    async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const block_geode_id = firstElement(await dataStore.getBlocksGeodeIds(id));
      const block_ids = await dataStore.getMeshComponentsBlockIds(id, [block_geode_id]);
      const color = { red: 255, green: 0, blue: 0, alpha: 0.5 };
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      await dataStyleStore.setModelBlocksPointsRemoteColor(id, [block_geode_id], color);
      await sleep(SLEEP_MS);

      expect(spy).toHaveBeenCalledWith(
        {
          schema: model_blocks_points_schemas.color,
          params: { viewer_id: "viewer_1", id, block_ids, color },
        },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(dataStyleStore.modelBlockPointsRemoteColor(id, block_geode_id)).toStrictEqual(color);
      expect(dataStyleStore.modelBlockPointsRemoteActiveColoring(id, block_geode_id)).toBe(
        "constant",
      );
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "blocks points vertex attribute",
    async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const blockGeodeIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const block_ids = await dataStore.getMeshComponentsBlockIds(id, blockGeodeIds);
      const name = "points";
      const colorMap = "batlow";
      await dataStyleStore.setModelBlocksPointsRemoteVertexAttributeName(id, blockGeodeIds, name);
      await dataStyleStore.setModelBlocksPointsRemoteVertexAttributeColorMap(
        id,
        blockGeodeIds,
        colorMap,
      );
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      await dataStyleStore.setModelBlocksPointsRemoteVertexAttributeRange(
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
        { schema: model_blocks_points_schemas.attribute.vertex.attribute, params },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );

      const block_geode_id = firstElement(blockGeodeIds);

      expect(dataStyleStore.modelBlockPointsRemoteActiveColoring(id, block_geode_id)).toBe(
        "vertex",
      );
      expect(dataStyleStore.modelBlockPointsRemoteVertexAttributeName(id, block_geode_id)).toBe(
        name,
      );
    },
    TEST_TIMEOUT_MS,
  );
});
