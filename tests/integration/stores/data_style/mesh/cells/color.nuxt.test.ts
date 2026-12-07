// Third party imports
import { beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import {
  file_name,
  geode_object,
  mesh_cells_schemas,
} from "@ogw_tests/integration/helpers/data_style/mesh/cells";
import { Status } from "@ogw_front/utils/status";
import { lightRgb } from "@ogw_tests/integration/helpers/data_style/light";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useLightMeshCellsColor } from "@ogw_internal/stores/data_style/light/mesh/cells/color";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("mesh cells", () => {
  beforeAll(async () => {
    id = "";
    ({ id } = await setupIntegrationTests(file_name, geode_object));
    // The light view draws the light viewable the back serves
    useFakeRenderWindow();
    await useHybridViewerStore().addItem(id);
  }, beforeAllTimeout);

  describe("cells color", () => {
    test("color red", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const color = { red: 255, green: 0, blue: 0, alpha: 1 };
      const spy = vi.spyOn(viewerStore, "request");
      const result = dataStyleStore.setMeshCellsRemoteColor(id, color);

      expect(result).toBeInstanceOf(Promise);

      await result;
      const schema = mesh_cells_schemas.color;
      const params = { id, color };

      expect(spy).toHaveBeenCalledWith(
        { schema, params },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(dataStyleStore.meshCellsRemoteColor(id)).toStrictEqual(color);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("cells color reaches the light view", async () => {
      const color = { red: 255, green: 0, blue: 0, alpha: 1 };
      const lightSpy = vi.spyOn(useHybridViewerStore(), "setMeshColor");

      await useDataStyleStore().setMeshCellsRemoteColor(id, color);

      expect(lightSpy).toHaveBeenCalledWith(id, color);
      expect(useLightMeshCellsColor().meshCellsLightColor(id)).toStrictEqual(lightRgb(color));
    });
  });
});
