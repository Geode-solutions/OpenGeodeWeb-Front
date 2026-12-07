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
import { lightRgb } from "@ogw_tests/integration/helpers/data_style/light";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useLightMeshPolygonsColor } from "@ogw_internal/stores/data_style/light/mesh/polygons/color";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("mesh polygons", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
    // The light view draws the light viewable the back serves
    useFakeRenderWindow();
    await useHybridViewerStore().addItem(id);
  }, beforeAllTimeout);

  describe("polygons color", () => {
    test("color red", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const color = { red: 255, green: 0, blue: 0, alpha: 1 };
      const spy = vi.spyOn(viewerStore, "request");
      const result = dataStyleStore.setMeshPolygonsRemoteColor(id, color);

      expect(result).toBeInstanceOf(Promise);

      await result;
      const schema = mesh_polygons_schemas.color;
      const params = { id, color };

      expect(spy).toHaveBeenCalledWith(
        { schema, params },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(dataStyleStore.meshPolygonsRemoteColor(id)).toStrictEqual(color);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("polygons color reaches the light view", async () => {
      const color = { red: 255, green: 0, blue: 0, alpha: 1 };
      const lightSpy = vi.spyOn(useHybridViewerStore(), "setMeshColor");

      await useDataStyleStore().setMeshPolygonsRemoteColor(id, color);

      expect(lightSpy).toHaveBeenCalledWith(id, color);
      expect(useLightMeshPolygonsColor().meshPolygonsLightColor(id)).toStrictEqual(lightRgb(color));
    });
  });
});
