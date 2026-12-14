// Third party imports
import { beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import {
  SLEEP_MS,
  file_name,
  geode_object,
} from "@ogw_tests/integration/helpers/data_style/model/common";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { addLightItem } from "@ogw_tests/integration/helpers/data_style/light";
import { firstElement } from "@ogw_tests/integration/helpers/arrays";
import { model_edges_schemas } from "@ogw_tests/integration/helpers/data_style/model/edges";
import { sleep } from "@ogw_tests/integration/helpers/timing";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const COMPONENT_EDGES_WIDTH = 8;
const MODEL_EDGES_WIDTH = 1;

let id = "";

describe("model edges", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
    // The light view draws the light viewable the back serves
    useFakeRenderWindow();
    await addLightItem(id);
  }, beforeAllTimeout);

  describe("edges width", () => {
    test("model edges width overrides components", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const surface_id = firstElement(await dataStore.getSurfacesGeodeIds(id));
      await dataStyleStore.setModelSurfacesEdgesRemoteWidth(
        id,
        [surface_id],
        COMPONENT_EDGES_WIDTH,
      );
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      await dataStyleStore.setModelEdgesRemoteWidth(id, MODEL_EDGES_WIDTH);
      await sleep(SLEEP_MS);

      expect(spy).toHaveBeenCalledWith(
        {
          schema: model_edges_schemas.width,
          params: { viewer_id: "viewer_1", id, width: MODEL_EDGES_WIDTH },
        },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(dataStyleStore.modelEdgesRemoteWidth(id)).toBe(MODEL_EDGES_WIDTH);
      expect(dataStyleStore.modelSurfaceEdgesRemoteWidth(id, surface_id)).toBe(MODEL_EDGES_WIDTH);
    });

    test("edges width reaches the light view", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const lightSpy = vi.spyOn(useHybridViewerStore("viewer_1"), "setLineWidth");

      await dataStyleStore.setModelEdgesRemoteWidth(id, MODEL_EDGES_WIDTH);
      await sleep(SLEEP_MS);

      expect(lightSpy).toHaveBeenCalledWith(id, MODEL_EDGES_WIDTH);
      expect(dataStyleStore.modelEdgesLightWidth(id)).toBe(MODEL_EDGES_WIDTH);
    });
  });
});
