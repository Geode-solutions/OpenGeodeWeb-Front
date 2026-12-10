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

describe("model surfaces polygon stored configs", () => {
  beforeAll(async () => {
    ({ id, projectFolderPath } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  afterAll(async () => {
    await cleanupBackend(projectFolderPath);
  });

  describe("surfaces polygon attribute", () => {
    test(
      "stored configs 1 - select attribute triangle_vertices and item 2",
      async () => {
        const dataStyleStore = useDataStyleStore();
        const dataStore = useDataStore();
        const surfaceIds = assertNonEmpty(await dataStore.getSurfacesGeodeIds(id));
        const surface_id = firstElement(surfaceIds);
        await dataStyleStore.setModelSurfacesPolygonAttributeName(
          id,
          surfaceIds,
          "triangle_vertices",
        );
        await dataStyleStore.setModelSurfacesPolygonAttributeItem(id, surfaceIds, 2);

        expect(dataStyleStore.modelSurfacesPolygonAttributeName(id, surface_id)).toBe(
          "triangle_vertices",
        );
        expect(dataStyleStore.modelSurfacesPolygonAttributeItem(id, surface_id)).toBe(2);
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
        await dataStyleStore.setModelSurfacesPolygonAttributeRange(
          id,
          surfaceIds,
          MINIMUM_RANGE,
          MAXIMUM_RANGE,
        );
        await dataStyleStore.setModelSurfacesPolygonAttributeColorMap(id, surfaceIds, "budaS");
        await sleep(SLEEP_MS);

        expect(dataStyleStore.modelSurfacesPolygonAttributeRange(id, surface_id)).toStrictEqual([
          MINIMUM_RANGE,
          MAXIMUM_RANGE,
        ]);
        expect(dataStyleStore.modelSurfacesPolygonAttributeColorMap(id, surface_id)).toBe("budaS");
      },
      TEST_TIMEOUT_MS,
    );

    test(
      "stored configs 3 - select triangle_adjacents",
      async () => {
        const dataStyleStore = useDataStyleStore();
        const dataStore = useDataStore();
        const surfaceIds = assertNonEmpty(await dataStore.getSurfacesGeodeIds(id));
        const surface_id = firstElement(surfaceIds);
        await dataStyleStore.setModelSurfacesPolygonAttributeName(
          id,
          surfaceIds,
          "triangle_adjacents",
        );
        await dataStyleStore.setModelSurfacesPolygonAttributeItem(id, surfaceIds, 0);

        expect(dataStyleStore.modelSurfacesPolygonAttributeName(id, surface_id)).toBe(
          "triangle_adjacents",
        );
        expect(dataStyleStore.modelSurfacesPolygonAttributeItem(id, surface_id)).toBe(0);
      },
      TEST_TIMEOUT_MS,
    );

    test(
      "stored configs 4 - switch back to triangle_vertices and verify restoration",
      async () => {
        const dataStyleStore = useDataStyleStore();
        const dataStore = useDataStore();
        const surfaceIds = assertNonEmpty(await dataStore.getSurfacesGeodeIds(id));
        const surface_id = firstElement(surfaceIds);
        await dataStyleStore.setModelSurfacesPolygonAttributeName(
          id,
          surfaceIds,
          "triangle_vertices",
        );

        expect(dataStyleStore.modelSurfacesPolygonAttributeName(id, surface_id)).toBe(
          "triangle_vertices",
        );
        expect(dataStyleStore.modelSurfacesPolygonAttributeItem(id, surface_id)).toBe(2);
        expect(dataStyleStore.modelSurfacesPolygonAttributeRange(id, surface_id)).toStrictEqual([
          MINIMUM_RANGE,
          MAXIMUM_RANGE,
        ]);
        expect(dataStyleStore.modelSurfacesPolygonAttributeColorMap(id, surface_id)).toBe("budaS");
      },
      TEST_TIMEOUT_MS,
    );
  });
});
