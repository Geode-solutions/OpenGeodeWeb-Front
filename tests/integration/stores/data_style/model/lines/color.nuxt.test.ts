// Third party imports
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import {
  SLEEP_MS,
  file_name,
  geode_object,
  sleep,
} from "@ogw_tests/integration/helpers/data_style/model/common";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { Status } from "@ogw_front/utils/status";
import { cleanupBackend } from "@ogw_server/utils/cleanup";
import { model_lines_schemas } from "@ogw_tests/integration/helpers/data_style/model/lines";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";
let projectFolderPath = "";

describe("model lines", () => {
  beforeAll(async () => {
    ({ id, projectFolderPath } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  afterAll(async () => {
    await cleanupBackend(projectFolderPath);
  });

  describe("lines color", () => {
    test("color red", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const line_ids = await dataStore.getLinesGeodeIds(id);
      const lines_viewer_ids = await dataStore.getMeshComponentsViewerIds(id, line_ids);
      const color = { red: 255, green: 0, blue: 0, alpha: 1 };
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      const result = dataStyleStore.setModelLinesColor(id, line_ids, color);

      expect(result).toBeInstanceOf(Promise);

      await result;
      await sleep(SLEEP_MS);
      const schema = model_lines_schemas.color;
      const params = { id, block_ids: lines_viewer_ids, color, color_mode: "constant" };

      expect(spy).toHaveBeenCalledWith(
        { schema, params },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );

      for (const line_id of line_ids) {
        expect(dataStyleStore.modelLineColor(id, line_id)).toStrictEqual(color);
      }

      expect(viewerStore.status).toBe(Status.CONNECTED);
    });
  });
});
