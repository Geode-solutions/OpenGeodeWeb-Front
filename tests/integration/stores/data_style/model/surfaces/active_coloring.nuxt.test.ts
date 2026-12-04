// Third party imports
import { afterAll, beforeAll, describe, expect, test } from "vitest";

// Local imports
import {
  TEST_TIMEOUT_MS,
  file_name,
  firstElement,
  geode_object,
} from "@ogw_tests/integration/helpers/data_style/model/common";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { Status } from "@ogw_front/utils/status";
import { cleanupBackend } from "@ogw_server/utils/cleanup";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";
let projectFolderPath = "";

describe("model surfaces", () => {
  beforeAll(async () => {
    ({ id, projectFolderPath } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  afterAll(async () => {
    await cleanupBackend(projectFolderPath);
  });

  describe("surface component active coloring", () => {
    test(
      "coloring color",
      async () => {
        const dataStyleStore = useDataStyleStore();
        const viewerStore = useViewerStore();
        const dataStore = useDataStore();
        const surface_ids = await dataStore.getSurfacesGeodeIds(id);
        const surface_id = firstElement(surface_ids);
        const coloringName = "constant";
        const result = dataStyleStore.setModelComponentActiveColoring(id, surface_id, coloringName);

        expect(result).toBeInstanceOf(Promise);

        await result;

        expect(dataStyleStore.modelSurfaceActiveColoring(id, surface_id)).toBe(coloringName);
        expect(viewerStore.status).toBe(Status.CONNECTED);
      },
      TEST_TIMEOUT_MS,
    );

    test(
      "coloring vertex",
      async () => {
        const dataStyleStore = useDataStyleStore();
        const viewerStore = useViewerStore();
        const dataStore = useDataStore();
        const surface_ids = await dataStore.getSurfacesGeodeIds(id);
        const surface_id = firstElement(surface_ids);
        await dataStyleStore.setModelSurfacesVertexAttributeName(id, [surface_id], "points");
        const coloringName = "vertex";
        const result = dataStyleStore.setModelComponentActiveColoring(id, surface_id, coloringName);

        expect(result).toBeInstanceOf(Promise);

        await result;

        expect(dataStyleStore.modelSurfaceActiveColoring(id, surface_id)).toBe(coloringName);
        expect(viewerStore.status).toBe(Status.CONNECTED);
      },
      TEST_TIMEOUT_MS,
    );

    test(
      "coloring polygon",
      async () => {
        const dataStyleStore = useDataStyleStore();
        const viewerStore = useViewerStore();
        const dataStore = useDataStore();
        const surface_ids = await dataStore.getSurfacesGeodeIds(id);
        const surface_id = firstElement(surface_ids);
        await dataStyleStore.setModelSurfacesPolygonAttributeName(
          id,
          [surface_id],
          "test_attribute",
        );
        const coloringName = "polygon";
        const result = dataStyleStore.setModelComponentActiveColoring(id, surface_id, coloringName);

        expect(result).toBeInstanceOf(Promise);

        await result;

        expect(dataStyleStore.modelSurfaceActiveColoring(id, surface_id)).toBe(coloringName);
        expect(viewerStore.status).toBe(Status.CONNECTED);
      },
      TEST_TIMEOUT_MS,
    );
  });
});
