// Third party imports
import { beforeAll, describe, expect, test } from "vitest";

// Local imports
import { OPACITY, file_name, geode_object } from "@ogw_tests/integration/helpers/data_style/image";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { Status } from "@ogw_front/utils/status";
import { assertDefined } from "@ogw_tests/utils";
import { importFile } from "@ogw_front/utils/import_workflow";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

describe("image", () => {
  beforeAll(async () => {
    await setupIntegrationTests(file_name, geode_object);
  }, beforeAllTimeout);

  describe("raster image 3d", () => {
    test("is imported and styled as an image", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const [imported] = await importFile("test.og_img3d", "RasterImage3D");
      const id3d = assertDefined(imported, "No object imported from test.og_img3d");
      const item = await useDataStore().item(id3d);

      expect(item.viewer_object_type).toBe("image");

      await dataStyleStore.setImageRemoteOpacity(id3d, OPACITY);
      await dataStyleStore.setVisibility(id3d, false);

      expect(dataStyleStore.imageRemoteOpacity(id3d)).toBe(OPACITY);
      expect(dataStyleStore.imageRemoteVisibility(id3d)).toBe(false);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });
  });
});
