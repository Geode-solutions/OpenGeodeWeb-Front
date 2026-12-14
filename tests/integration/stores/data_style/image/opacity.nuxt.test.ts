// Third party imports
import { beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import {
  OPACITY,
  file_name,
  geode_object,
  image_schemas,
} from "@ogw_tests/integration/helpers/data_style/image";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { Status } from "@ogw_front/utils/status";
import { addLightItem } from "@ogw_tests/integration/helpers/data_style/light";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("image", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
    // The light view draws the light viewable the back serves
    useFakeRenderWindow();
    await addLightItem(id);
  }, beforeAllTimeout);

  describe("image opacity", () => {
    test("opacity", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const spy = vi.spyOn(viewerStore, "request");
      await dataStyleStore.setImageRemoteOpacity(id, OPACITY);

      expect(spy).toHaveBeenCalledWith(
        { schema: image_schemas.opacity, params: { viewer_id: "viewer_1", id, opacity: OPACITY } },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(dataStyleStore.imageRemoteOpacity(id)).toBe(OPACITY);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("opacity reaches the light view", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const opacity = 0.5;
      const lightSpy = vi.spyOn(useHybridViewerStore("viewer_1"), "setOpacity");

      await dataStyleStore.setImageRemoteOpacity(id, opacity);

      expect(lightSpy).toHaveBeenCalledWith(id, opacity);
      expect(dataStyleStore.imageLightOpacity(id)).toBe(opacity);
    });
  });
});
