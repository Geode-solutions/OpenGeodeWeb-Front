// Third party imports
import { beforeAll, describe, expect, test } from "vitest";

// Local imports
import {
  TEST_TIMEOUT_MS,
  file_name,
  geode_object,
} from "@ogw_tests/integration/helpers/data_style/model/common";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { Status } from "@ogw_front/utils/status";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("model surfaces", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  describe("surfaces style", () => {
    test(
      "surfaces apply style",
      async () => {
        const dataStyleStore = useDataStyleStore("viewer_1");
        const viewerStore = useViewerStore();
        const result = dataStyleStore.applyModelSurfacesRemoteStyle(id);

        expect(result).toBeInstanceOf(Promise);

        await result;

        expect(viewerStore.status).toBe(Status.CONNECTED);
      },
      TEST_TIMEOUT_MS,
    );
  });
});
