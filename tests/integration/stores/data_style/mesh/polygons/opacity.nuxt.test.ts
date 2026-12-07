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
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useLightMeshPolygonsOpacity } from "@ogw_internal/stores/data_style/light/mesh/polygons/opacity";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const HALF_OPACITY = 0.5;

let id = "";

describe("mesh polygons", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
    // The light view draws the light viewable the back serves
    useFakeRenderWindow();
    await useHybridViewerStore().addItem(id);
  }, beforeAllTimeout);

  describe("polygons opacity", () => {
    test("opacity half", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const spy = vi.spyOn(viewerStore, "request");
      const result = dataStyleStore.setMeshPolygonsRemoteOpacity(id, HALF_OPACITY);

      expect(result).toBeInstanceOf(Promise);

      await result;
      const schema = mesh_polygons_schemas.opacity;
      const params = { id, opacity: HALF_OPACITY };

      expect(spy).toHaveBeenCalledWith(
        { schema, params },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(dataStyleStore.meshPolygonsRemoteOpacity(id)).toBe(HALF_OPACITY);
      expect(dataStyleStore.meshPolygonsRemoteColor(id)?.alpha).toBe(HALF_OPACITY);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("polygons opacity reaches the light view", async () => {
      const lightSpy = vi.spyOn(useHybridViewerStore(), "setOpacity");

      await useDataStyleStore().setMeshPolygonsRemoteOpacity(id, HALF_OPACITY);

      expect(lightSpy).toHaveBeenCalledWith(id, HALF_OPACITY);
      expect(useLightMeshPolygonsOpacity().meshPolygonsLightOpacity(id)).toBe(HALF_OPACITY);
    });
  });
});
