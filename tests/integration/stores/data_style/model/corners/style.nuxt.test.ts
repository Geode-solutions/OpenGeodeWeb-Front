// Third party imports
import { afterAll, beforeAll, describe, expect, test } from "vitest";

// Local imports
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { file_name, geode_object } from "@ogw_tests/integration/helpers/data_style/model/common";
import { Status } from "@ogw_front/utils/status";
import { cleanupBackend } from "@ogw_server/utils/cleanup";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";
let projectFolderPath = "";

describe("model corners", () => {
  beforeAll(async () => {
    ({ id, projectFolderPath } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  afterAll(async () => {
    await cleanupBackend(projectFolderPath);
  });

  describe("corner style", () => {
    test("corners apply style", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const result = dataStyleStore.applyModelCornersStyle(id);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(viewerStore.status).toBe(Status.CONNECTED);
    });
  });
});
