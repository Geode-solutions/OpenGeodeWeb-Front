// Third party imports
import { beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import {
  file_name,
  geode_object,
  mesh_points_schemas,
} from "@ogw_tests/integration/helpers/data_style/mesh/points";
import { Status } from "@ogw_front/utils/status";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useLightMeshPointsVisibility } from "@ogw_internal/stores/data_style/light/mesh/points/visibility";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("mesh points", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
    // The light view draws the light viewable the back serves
    useFakeRenderWindow();
    await useHybridViewerStore().addItem(id);
  }, beforeAllTimeout);

  describe("points visibility", () => {
    test("visibility true", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const visibility = true;
      const spy = vi.spyOn(viewerStore, "request");
      const result = dataStyleStore.setMeshPointsRemoteVisibility(id, visibility);

      expect(result).toBeInstanceOf(Promise);

      await result;
      const schema = mesh_points_schemas.visibility;
      const params = { id, visibility };

      expect(spy).toHaveBeenCalledWith(
        { schema, params },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(dataStyleStore.meshPointsRemoteVisibility(id)).toBe(visibility);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    // A curve's points are drawn over it
    test("points visibility reaches the light view", async () => {
      const visibility = true;
      const lightSpy = vi.spyOn(useHybridViewerStore(), "setPointsVisibility");

      await useDataStyleStore().setMeshPointsRemoteVisibility(id, visibility);

      expect(lightSpy).toHaveBeenCalledWith(id, visibility);
      expect(useLightMeshPointsVisibility().meshPointsLightVisibility(id)).toBe(visibility);
    });
  });
});
