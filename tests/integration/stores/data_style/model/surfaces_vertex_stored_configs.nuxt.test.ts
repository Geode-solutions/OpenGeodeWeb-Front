// Third party imports
import { afterAll, beforeAll, describe, expect, test } from "vitest";

// Local imports
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { assertNonEmpty } from "@ogw_tests/utils";
import { cleanupBackend } from "@ogw_server/utils/cleanup";
import { firstElement } from "@ogw_tests/integration/helpers/arrays";
import { sleep } from "@ogw_tests/integration/helpers/timing";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";

// Local constants
const file_name = "test.og_brep";
const geode_object = "BRep";
const SLEEP_MS = 200;
const MINIMUM_RANGE = 10;
const MAXIMUM_RANGE = 20;
const TEST_TIMEOUT_MS = 15_000;

let id = "";
let projectFolderPath = "";

describe("model surfaces vertex stored configs", () => {
  beforeAll(async () => {
    ({ id, projectFolderPath } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  afterAll(async () => {
    await cleanupBackend(projectFolderPath);
  });

  describe("surfaces vertex attribute", () => {
    test(
      "stored configs 1 - select attribute points and item 2",
      async () => {
        const dataStyleStore = useDataStyleStore();
        const dataStore = useDataStore();
        const surfaceIds = assertNonEmpty(await dataStore.getSurfacesGeodeIds(id));
        const surface_id = firstElement(surfaceIds);
        await dataStyleStore.setModelSurfacesVertexAttributeName(id, surfaceIds, "points");
        await dataStyleStore.setModelSurfacesVertexAttributeItem(id, surfaceIds, 2);

        expect(dataStyleStore.modelSurfacesVertexAttributeName(id, surface_id)).toBe("points");
        expect(dataStyleStore.modelSurfacesVertexAttributeItem(id, surface_id)).toBe(2);
      },
      TEST_TIMEOUT_MS,
    );

    test(
      "stored configs 2 - set range and colormap",
      async () => {
        const dataStyleStore = useDataStyleStore();
        const dataStore = useDataStore();
        const surfaceIds = assertNonEmpty(await dataStore.getSurfacesGeodeIds(id));
        const surface_id = firstElement(surfaceIds);
        await dataStyleStore.setModelSurfacesVertexAttributeRange(
          id,
          surfaceIds,
          MINIMUM_RANGE,
          MAXIMUM_RANGE,
        );
        await dataStyleStore.setModelSurfacesVertexAttributeColorMap(id, surfaceIds, "budaS");
        await sleep(SLEEP_MS);

        expect(dataStyleStore.modelSurfacesVertexAttributeRange(id, surface_id)).toStrictEqual([
          MINIMUM_RANGE,
          MAXIMUM_RANGE,
        ]);
        expect(dataStyleStore.modelSurfacesVertexAttributeColorMap(id, surface_id)).toBe("budaS");
      },
      TEST_TIMEOUT_MS,
    );

    test(
      "stored configs 3 - select unique_vertices",
      async () => {
        const dataStyleStore = useDataStyleStore();
        const dataStore = useDataStore();
        const surfaceIds = assertNonEmpty(await dataStore.getSurfacesGeodeIds(id));
        const surface_id = firstElement(surfaceIds);
        await dataStyleStore.setModelSurfacesVertexAttributeName(id, surfaceIds, "unique_vertices");
        await dataStyleStore.setModelSurfacesVertexAttributeItem(id, surfaceIds, 0);

        expect(dataStyleStore.modelSurfacesVertexAttributeName(id, surface_id)).toBe(
          "unique_vertices",
        );
        expect(dataStyleStore.modelSurfacesVertexAttributeItem(id, surface_id)).toBe(0);
      },
      TEST_TIMEOUT_MS,
    );

    test(
      "stored configs 4 - switch back to points and verify restoration",
      async () => {
        const dataStyleStore = useDataStyleStore();
        const dataStore = useDataStore();
        const surfaceIds = assertNonEmpty(await dataStore.getSurfacesGeodeIds(id));
        const surface_id = firstElement(surfaceIds);
        await dataStyleStore.setModelSurfacesVertexAttributeName(id, surfaceIds, "points");

        expect(dataStyleStore.modelSurfacesVertexAttributeName(id, surface_id)).toBe("points");
        expect(dataStyleStore.modelSurfacesVertexAttributeItem(id, surface_id)).toBe(2);
        expect(dataStyleStore.modelSurfacesVertexAttributeRange(id, surface_id)).toStrictEqual([
          MINIMUM_RANGE,
          MAXIMUM_RANGE,
        ]);
        expect(dataStyleStore.modelSurfacesVertexAttributeColorMap(id, surface_id)).toBe("budaS");
      },
      TEST_TIMEOUT_MS,
    );
  });
});
