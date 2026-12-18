// Third party imports
import { beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import {
  SLEEP_MS,
  file_name,
  geode_object,
} from "@ogw_tests/integration/helpers/data_style/model/common";
import { addLightItem, lightRgb } from "@ogw_tests/integration/helpers/data_style/light";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { Status } from "@ogw_front/utils/status";
import { firstElement } from "@ogw_tests/integration/helpers/arrays";
import { model_lines_schemas } from "@ogw_tests/integration/helpers/data_style/model/lines";
import { sleep } from "@ogw_tests/integration/helpers/timing";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("model lines", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
    // The light view draws the light viewable the back serves
    useFakeRenderWindow();
    await addLightItem(id);
  }, beforeAllTimeout);

  describe("lines color", () => {
    test("color red", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const line_ids = await dataStore.getLinesGeodeIds(id);
      const lines_viewer_ids = await dataStore.getMeshComponentsBlockIds(id, line_ids);
      const color = { red: 255, green: 0, blue: 0, alpha: 1 };
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      const result = dataStyleStore.setModelLinesRemoteColor(id, line_ids, color);

      expect(result).toBeInstanceOf(Promise);

      await result;
      await sleep(SLEEP_MS);
      const schema = model_lines_schemas.color;
      const params = {
        viewer_id: "viewer_1",
        id,
        block_ids: lines_viewer_ids,
        color,
        color_mode: "constant",
      };

      expect(spy).toHaveBeenCalledWith(
        { schema, params },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );

      for (const line_id of line_ids) {
        expect(dataStyleStore.modelLineRemoteColor(id, line_id)).toStrictEqual(color);
      }

      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("lines color reaches the light view", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const lineIds = await useDataStore().getLinesGeodeIds(id);
      const lineId = firstElement(lineIds);
      const color = { red: 0, green: 255, blue: 0, alpha: 1 };
      const lightSpy = vi.spyOn(useHybridViewerStore("viewer_1"), "setComponentsColors");

      await dataStyleStore.setModelLinesRemoteColor(id, lineIds, color);
      await sleep(SLEEP_MS);

      expect(lightSpy).toHaveBeenCalledWith(id, expect.objectContaining({ [lineId]: color }));
      expect(dataStyleStore.modelComponentLightColor(id, lineId)).toStrictEqual(lightRgb(color));
    });
  });
});
