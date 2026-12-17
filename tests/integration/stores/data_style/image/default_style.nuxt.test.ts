// Third party imports
import { beforeAll, describe, expect, test } from "vitest";

// Local imports
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { file_name, geode_object } from "@ogw_tests/integration/helpers/data_style/image";
import { Status } from "@ogw_front/utils/status";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("image", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  test("a raster image is imported as an image", async () => {
    const dataStyleStore = useDataStyleStore("viewer_1");
    const item = await useDataStore().item(id);

    expect(item.viewer_object_type).toBe("image");
    expect(dataStyleStore.imageRemoteVisibility(id)).toBe(true);
    expect(dataStyleStore.imageRemoteOpacity(id)).toBe(1);
  });

  describe("apply image default style", () => {
    test("apply image default style", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      await dataStyleStore.applyImageRemoteStyle(id);

      expect(viewerStore.status).toBe(Status.CONNECTED);
    });
  });
});
