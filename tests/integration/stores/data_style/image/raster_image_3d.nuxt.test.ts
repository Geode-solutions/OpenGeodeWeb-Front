// Third party imports
import { afterAll, beforeAll, describe, expect, test } from "vitest";

// Local imports
import { OPACITY, file_name, geode_object } from "@ogw_tests/integration/helpers/data_style/image";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { Status } from "@ogw_front/utils/status";
import { assertDefined } from "@ogw_tests/utils";
import { cleanupBackend } from "@ogw_server/utils/cleanup";
import { importFile } from "@ogw_front/utils/import_workflow";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

let projectFolderPath = "";

describe("image", () => {
  beforeAll(async () => {
    ({ projectFolderPath } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  afterAll(async () => {
    await cleanupBackend(projectFolderPath);
  });

  describe("raster image 3d", () => {
    test("is imported and styled as an image", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const [imported] = await importFile("test.og_img3d", "RasterImage3D");
      const id3d = assertDefined(imported, "No object imported from test.og_img3d");
      const item = await useDataStore().item(id3d);

      expect(item.viewer_object_type).toBe("image");

      await dataStyleStore.setImageOpacity(id3d, OPACITY);
      await dataStyleStore.setVisibility(id3d, false);

      expect(dataStyleStore.imageOpacity(id3d)).toBe(OPACITY);
      expect(dataStyleStore.imageVisibility(id3d)).toBe(false);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });
  });
});
