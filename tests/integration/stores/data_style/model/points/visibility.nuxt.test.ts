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

  describe("points visibility", () => {
    test("visibility true", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const visibility = true;
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      const result = dataStyleStore.setModelPointsRemoteVisibility(id, visibility);

      expect(result).toBeInstanceOf(Promise);

      await result;
      await sleep(SLEEP_MS);
      const schema = model_points_schemas.visibility;
      const params = { viewer_id: "viewer_1", id, visibility };

      expect(spy).toHaveBeenCalledWith(
        { schema, params },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(dataStyleStore.modelPointsRemoteVisibility(id)).toBe(visibility);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("points visibility reaches the light view", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const visibility = true;
      const lightSpy = vi.spyOn(useHybridViewerStore("viewer_1"), "setPointsVisibility");

      await dataStyleStore.setModelPointsRemoteVisibility(id, visibility);
      await sleep(SLEEP_MS);

      expect(lightSpy).toHaveBeenCalledWith(id, visibility);
      expect(dataStyleStore.modelPointsLightVisibility(id)).toBe(visibility);
    });
  });
});
