// Third party imports
import { beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import {
  file_name,
  geode_object,
  mesh_edges_schemas,
} from "@ogw_tests/integration/helpers/data_style/mesh/edges";
import { Status } from "@ogw_front/utils/status";
import { addLightItem } from "@ogw_tests/integration/helpers/data_style/light";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("mesh edges", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
    // The light view draws the light viewable the back serves
    useFakeRenderWindow();
    await addLightItem(id);
  }, beforeAllTimeout);

  describe("edges", () => {
    test("edges color red", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const color = { red: 255, green: 0, blue: 0, alpha: 1 };
      const spy = vi.spyOn(viewerStore, "request");
      const result = dataStyleStore.setMeshEdgesRemoteColor(id, color);

      expect(result).toBeInstanceOf(Promise);

      await result;
      const schema = mesh_edges_schemas.color;
      const params = { viewer_id: "viewer_1", id, color };

      expect(spy).toHaveBeenCalledWith(
        { schema, params },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(dataStyleStore.meshEdgesRemoteColor(id)).toStrictEqual(color);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    // A curve's edges are its main element: their color is the color of its whole light actor
    test("edges color reaches the light view", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const color = { red: 0, green: 255, blue: 0, alpha: 1 };
      const setMeshColor = vi.spyOn(useHybridViewerStore("viewer_1"), "setMeshColor");

      await dataStyleStore.setMeshEdgesRemoteColor(id, color);

      expect(setMeshColor).toHaveBeenCalledWith(id, color);
      expect(dataStyleStore.meshEdgesLightColor(id)).toStrictEqual({
        red: color.red,
        green: color.green,
        blue: color.blue,
      });
    });
  });
});
