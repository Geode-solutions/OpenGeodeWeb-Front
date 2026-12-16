// Third party imports
import { beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import {
  file_name,
  geode_object,
  mesh_polygons_schemas,
} from "@ogw_tests/integration/helpers/data_style/mesh/polygons";
import { Status } from "@ogw_front/utils/status";
import { addLightItem } from "@ogw_tests/integration/helpers/data_style/light";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("mesh polygons", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
    // The light view draws the light viewable the back serves
    useFakeRenderWindow();
    await addLightItem(id);
  }, beforeAllTimeout);

  describe("polygons visibility", () => {
    test("visibility true", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const visibility = true;
      const spy = vi.spyOn(viewerStore, "request");
      const result = dataStyleStore.setMeshPolygonsRemoteVisibility(id, visibility);

      expect(result).toBeInstanceOf(Promise);

      await result;
      const schema = mesh_polygons_schemas.visibility;
      const params = { viewer_id: "viewer_1", id, visibility };

      expect(spy).toHaveBeenCalledWith(
        { schema, params },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(dataStyleStore.meshPolygonsRemoteVisibility(id)).toBe(visibility);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("polygons visibility reaches the light view", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const visibility = false;
      const lightSpy = vi.spyOn(useHybridViewerStore("viewer_1"), "setVisibility");

      await dataStyleStore.setMeshPolygonsRemoteVisibility(id, visibility);

      expect(lightSpy).toHaveBeenCalledWith(id, visibility);
      expect(dataStyleStore.meshPolygonsLightVisibility(id)).toBe(visibility);
    });
  });
});
