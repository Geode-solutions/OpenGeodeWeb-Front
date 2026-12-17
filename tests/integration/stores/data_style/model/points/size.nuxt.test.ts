// Third party imports
import { beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import {
  SLEEP_MS,
  file_name,
  geode_object,
} from "@ogw_tests/integration/helpers/data_style/model/common";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { Status } from "@ogw_front/utils/status";
import { addLightItem } from "@ogw_tests/integration/helpers/data_style/light";
import { model_points_schemas } from "@ogw_tests/integration/helpers/data_style/model/points";
import { sleep } from "@ogw_tests/integration/helpers/timing";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("model points", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
    // The light view draws the light viewable the back serves
    useFakeRenderWindow();
    await addLightItem(id);
  }, beforeAllTimeout);

  describe("points size", () => {
    test("size 20", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const size = 20;
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      const result = dataStyleStore.setModelPointsRemoteSize(id, size);

      expect(result).toBeInstanceOf(Promise);

      await result;
      await sleep(SLEEP_MS);
      const schema = model_points_schemas.size;
      const params = { viewer_id: "viewer_1", id, size };

      expect(spy).toHaveBeenCalledWith(
        { schema, params },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(dataStyleStore.modelPointsRemoteSize(id)).toBe(size);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("points size reaches the light view", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const size = 20;
      const lightSpy = vi.spyOn(useHybridViewerStore("viewer_1"), "setPointSize");

      await dataStyleStore.setModelPointsRemoteSize(id, size);
      await sleep(SLEEP_MS);

      expect(lightSpy).toHaveBeenCalledWith(id, size);
      expect(dataStyleStore.modelPointsLightSize(id)).toBe(size);
    });
  });
});
