// Third party imports
import { beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import {
  SLEEP_MS,
  TEST_TIMEOUT_MS,
  file_name,
  geode_object,
} from "@ogw_tests/integration/helpers/data_style/model/common";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { Status } from "@ogw_front/utils/status";
import { addLightItem } from "@ogw_tests/integration/helpers/data_style/light";
import { firstElement } from "@ogw_tests/integration/helpers/arrays";
import { model_surfaces_schemas } from "@ogw_tests/integration/helpers/data_style/model/surfaces";
import { sleep } from "@ogw_tests/integration/helpers/timing";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("model surfaces", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
    // The light view draws the light viewable the back serves
    useFakeRenderWindow();
    await addLightItem(id);
  }, beforeAllTimeout);

  describe("surfaces visibility", () => {
    test(
      "visibility true",
      async () => {
        const dataStyleStore = useDataStyleStore("viewer_1");
        const viewerStore = useViewerStore();
        const dataStore = useDataStore();
        const surface_ids = await dataStore.getSurfacesGeodeIds(id);
        const surface_viewer_ids = await dataStore.getMeshComponentsBlockIds(id, surface_ids);
        const visibility = true;
        const spy = vi.spyOn(viewerStore, "request");
        spy.mockClear();
        const result = dataStyleStore.setModelSurfacesRemoteVisibility(id, surface_ids, visibility);

        expect(result).toBeInstanceOf(Promise);

        await result;
        await sleep(SLEEP_MS);
        const schema = model_surfaces_schemas.visibility;
        const params = { viewer_id: "viewer_1", id, block_ids: surface_viewer_ids, visibility };

        expect(spy).toHaveBeenCalledWith(
          { schema, params },
          {
            // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
            response_function: expect.any(Function),
          },
        );

        for (const surface_id of surface_ids) {
          expect(dataStyleStore.modelSurfaceRemoteVisibility(id, surface_id)).toBe(visibility);
        }

        expect(viewerStore.status).toBe(Status.CONNECTED);
      },
      TEST_TIMEOUT_MS,
    );

    test("surfaces visibility reaches the light view", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const surfaceIds = await useDataStore().getSurfacesGeodeIds(id);
      const surfaceId = firstElement(surfaceIds);
      const visibility = false;
      const lightSpy = vi.spyOn(useHybridViewerStore("viewer_1"), "setComponentsVisibility");

      await dataStyleStore.setModelSurfacesRemoteVisibility(id, surfaceIds, visibility);
      await sleep(SLEEP_MS);

      expect(lightSpy).toHaveBeenCalledWith(id, surfaceIds, visibility);
      expect(dataStyleStore.modelComponentLightVisibility(id, surfaceId)).toBe(visibility);
    });
  });
});
