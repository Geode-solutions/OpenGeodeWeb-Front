// Third party imports
import { beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import {
  MAXIMUM_RANGE,
  MINIMUM_RANGE,
  SLEEP_MS,
  file_name,
  geode_object,
} from "@ogw_tests/integration/helpers/data_style/model/common";
import { assertDefined, assertNonEmpty } from "@ogw_tests/utils";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import { Status } from "@ogw_front/utils/status";
import { model_blocks_schemas } from "@ogw_tests/integration/helpers/data_style/model/blocks";
import { sleep } from "@ogw_tests/integration/helpers/timing";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("model blocks", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  describe("blocks polyhedron attribute", () => {
    test("coloring polyhedron attribute — no request until range+colormap set", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      const result = dataStyleStore.setModelBlocksRemotePolyhedronAttributeName(
        id,
        blockIds,
        "test_attribute",
      );

      expect(result).toBeInstanceOf(Promise);

      await result;
      await sleep(SLEEP_MS);

      // No request sent yet since minimum/maximum/colorMap are still undefined
      expect(spy).not.toHaveBeenCalled();

      for (const block_id of blockIds) {
        expect(dataStyleStore.modelBlocksRemotePolyhedronAttributeName(id, block_id)).toBe(
          "test_attribute",
        );
      }

      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("coloring polyhedron attribute — request sent when all params defined", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const block_viewer_ids = await dataStore.getMeshComponentsBlockIds(id, blockIds);
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      await dataStyleStore.setModelBlocksRemotePolyhedronAttributeName(
        id,
        blockIds,
        "test_attribute",
      );
      await dataStyleStore.setModelBlocksRemotePolyhedronAttributeRange(
        id,
        blockIds,
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      );
      await dataStyleStore.setModelBlocksRemotePolyhedronAttributeColorMap(id, blockIds, "budaS");
      await sleep(SLEEP_MS);
      const lastCall = assertDefined(spy.mock.calls.at(-1));

      expect(lastCall[0].schema).toStrictEqual(model_blocks_schemas.attribute.polyhedron.attribute);
      expect(lastCall[0].params).toStrictEqual(
        expect.objectContaining({
          id,
          block_ids: block_viewer_ids,
          name: "test_attribute",
          item: 0,
          minimum: MINIMUM_RANGE,
          maximum: MAXIMUM_RANGE,
          no_data_color: DEFAULT_NO_DATA_COLOR,
        }),
      );
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("stored configs 1 - select attribute tetrahedron_vertices and item 2", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const block_id = assertDefined(blockIds[0]);
      await dataStyleStore.setModelBlocksRemotePolyhedronAttributeName(
        id,
        blockIds,
        "tetrahedron_vertices",
      );
      await dataStyleStore.setModelBlocksRemotePolyhedronAttributeItem(id, blockIds, 2);

      expect(dataStyleStore.modelBlocksRemotePolyhedronAttributeName(id, block_id)).toBe(
        "tetrahedron_vertices",
      );
      expect(dataStyleStore.modelBlocksRemotePolyhedronAttributeItem(id, block_id)).toBe(2);
    });

    test("stored configs 2 - set range and colormap", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const block_id = assertDefined(blockIds[0]);
      await dataStyleStore.setModelBlocksRemotePolyhedronAttributeRange(
        id,
        blockIds,
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      );
      await dataStyleStore.setModelBlocksRemotePolyhedronAttributeColorMap(id, blockIds, "budaS");
      await sleep(SLEEP_MS);

      expect(dataStyleStore.modelBlocksRemotePolyhedronAttributeRange(id, block_id)).toStrictEqual([
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      ]);
      expect(dataStyleStore.modelBlocksRemotePolyhedronAttributeColorMap(id, block_id)).toBe(
        "budaS",
      );
    });

    test("stored configs 3 - select tetrahedron_adjacents", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const block_id = assertDefined(blockIds[0]);
      await dataStyleStore.setModelBlocksRemotePolyhedronAttributeName(
        id,
        blockIds,
        "tetrahedron_adjacents",
      );
      await dataStyleStore.setModelBlocksRemotePolyhedronAttributeItem(id, blockIds, 0);

      expect(dataStyleStore.modelBlocksRemotePolyhedronAttributeName(id, block_id)).toBe(
        "tetrahedron_adjacents",
      );
      expect(dataStyleStore.modelBlocksRemotePolyhedronAttributeItem(id, block_id)).toBe(0);
    });

    test("stored configs 4 - switch back to tetrahedron_vertices and verify restoration", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const block_id = assertDefined(blockIds[0]);
      await dataStyleStore.setModelBlocksRemotePolyhedronAttributeName(
        id,
        blockIds,
        "tetrahedron_vertices",
      );

      expect(dataStyleStore.modelBlocksRemotePolyhedronAttributeName(id, block_id)).toBe(
        "tetrahedron_vertices",
      );
      expect(dataStyleStore.modelBlocksRemotePolyhedronAttributeItem(id, block_id)).toBe(2);
      expect(dataStyleStore.modelBlocksRemotePolyhedronAttributeRange(id, block_id)).toStrictEqual([
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      ]);
      expect(dataStyleStore.modelBlocksRemotePolyhedronAttributeColorMap(id, block_id)).toBe(
        "budaS",
      );
    });
  });
});
