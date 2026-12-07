// Third party imports
import { beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import {
  SLEEP_MS,
  file_name,
  firstElement,
  geode_object,
  sleep,
} from "@ogw_tests/integration/helpers/data_style/model/common";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { Status } from "@ogw_front/utils/status";
import { model_blocks_schemas } from "@ogw_tests/integration/helpers/data_style/model/blocks";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useLightModelTypeColor } from "@ogw_internal/stores/data_style/light/model/common_color";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("model blocks", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
    // The light view draws the light viewable the back serves
    useFakeRenderWindow();
    await useHybridViewerStore().addItem(id);
  }, beforeAllTimeout);

  describe("blocks color", () => {
    test("color red", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const block_ids = await dataStore.getBlocksGeodeIds(id);
      const block_viewer_ids = await dataStore.getMeshComponentsViewerIds(id, block_ids);
      const color = { red: 255, green: 0, blue: 0, alpha: 1 };
      const spy = vi.spyOn(viewerStore, "request");
      await dataStyleStore.setModelBlocksRemoteColor(id, block_ids, color);
      await sleep(SLEEP_MS);
      const schema = model_blocks_schemas.color;
      const params = { id, block_ids: block_viewer_ids, color, color_mode: "constant" };

      expect(spy).toHaveBeenCalledWith(
        { schema, params },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );

      for (const block_id of block_ids) {
        expect(dataStyleStore.modelBlockRemoteColor(id, block_id)).toStrictEqual(color);
      }

      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    // Blocks have no light part: the light view draws the surfaces bounding them
    test("blocks color reaches the light view", async () => {
      const blockIds = await useDataStore().getBlocksGeodeIds(id);
      const blockId = firstElement(blockIds);
      const color = { red: 0, green: 255, blue: 0, alpha: 1 };
      const lightSpy = vi.spyOn(useHybridViewerStore(), "setComponentsColors");

      await useDataStyleStore().setModelBlocksRemoteColor(id, blockIds, color);
      await sleep(SLEEP_MS);

      expect(lightSpy).toHaveBeenCalledWith(id, expect.objectContaining({ [blockId]: color }));
      expect(useLightModelTypeColor().modelComponentLightColor(id, blockId)).toBeUndefined();
    });
  });
});
