// Third party imports
import { afterAll, beforeAll, describe, expect, test } from "vitest";

// Local imports
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { file_name, geode_object } from "@ogw_tests/integration/helpers/data_style/image";
import { Status } from "@ogw_front/utils/status";
import { cleanupBackend } from "@ogw_server/utils/cleanup";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";
let projectFolderPath = "";

describe("image", () => {
  beforeAll(async () => {
    ({ id, projectFolderPath } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  afterAll(async () => {
    await cleanupBackend(projectFolderPath);
  });

  test("a raster image is imported as an image", async () => {
    const item = await useDataStore().item(id);

    expect(item.viewer_object_type).toBe("image");
    expect(useDataStyleStore().imageVisibility(id)).toBe(true);
    expect(useDataStyleStore().imageOpacity(id)).toBe(1);
  });

  describe("apply image default style", () => {
    test("apply image default style", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      await dataStyleStore.applyImageStyle(id);

      expect(viewerStore.status).toBe(Status.CONNECTED);
    });
  });
});
