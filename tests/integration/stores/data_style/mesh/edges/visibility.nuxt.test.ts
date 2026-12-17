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
    test("edges visibility", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const visibility = true;
      const spy = vi.spyOn(viewerStore, "request");
      const result = dataStyleStore.setMeshEdgesRemoteVisibility(id, visibility);

      expect(result).toBeInstanceOf(Promise);

      await result;
      const schema = mesh_edges_schemas.visibility;
      const params = { viewer_id: "viewer_1", id, visibility };

      expect(spy).toHaveBeenCalledWith(
        { schema, params },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(dataStyleStore.meshEdgesRemoteVisibility(id)).toBe(visibility);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    // A curve's edges are its main element: their visibility is the one of its whole light actor
    test("edges visibility reaches the light view", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const visibility = false;
      const lightSpy = vi.spyOn(useHybridViewerStore("viewer_1"), "setVisibility");

      await dataStyleStore.setMeshEdgesRemoteVisibility(id, visibility);

      expect(lightSpy).toHaveBeenCalledWith(id, visibility);
      expect(dataStyleStore.meshEdgesLightVisibility(id)).toBe(visibility);
    });
  });
});
