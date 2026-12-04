// Third party imports
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import {
  SLEEP_MS,
  file_name,
  firstElement,
  geode_object,
  sleep,
} from "@ogw_tests/integration/helpers/data_style/model/common";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { cleanupBackend } from "@ogw_server/utils/cleanup";
import { model_edges_schemas } from "@ogw_tests/integration/helpers/data_style/model/edges";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const COMPONENT_EDGES_WIDTH = 8;
const MODEL_EDGES_WIDTH = 1;

let id = "";
let projectFolderPath = "";

describe("model edges", () => {
  beforeAll(async () => {
    ({ id, projectFolderPath } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  afterAll(async () => {
    await cleanupBackend(projectFolderPath);
  });

  describe("edges width", () => {
    test("model edges width overrides components", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const surface_id = firstElement(await dataStore.getSurfacesGeodeIds(id));
      await dataStyleStore.setModelSurfacesEdgesWidth(id, [surface_id], COMPONENT_EDGES_WIDTH);
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      await dataStyleStore.setModelEdgesWidth(id, MODEL_EDGES_WIDTH);
      await sleep(SLEEP_MS);

      expect(spy).toHaveBeenCalledWith(
        { schema: model_edges_schemas.width, params: { id, width: MODEL_EDGES_WIDTH } },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(dataStyleStore.modelEdgesWidth(id)).toBe(MODEL_EDGES_WIDTH);
      expect(dataStyleStore.modelSurfaceEdgesWidth(id, surface_id)).toBe(MODEL_EDGES_WIDTH);
    });
  });
});
