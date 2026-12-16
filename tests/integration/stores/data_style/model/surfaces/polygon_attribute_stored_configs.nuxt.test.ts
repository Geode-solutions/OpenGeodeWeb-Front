// Third party imports
import { beforeAll, describe, expect, test } from "vitest";

// Local imports
import {
  MAXIMUM_RANGE,
  MINIMUM_RANGE,
  SLEEP_MS,
  TEST_TIMEOUT_MS,
  file_name,
  geode_object,
} from "@ogw_tests/integration/helpers/data_style/model/common";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { assertNonEmpty } from "@ogw_tests/utils";
import { firstElement } from "@ogw_tests/integration/helpers/arrays";
import { sleep } from "@ogw_tests/integration/helpers/timing";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";

let id = "";

describe("model surfaces", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  describe("surfaces polygon attribute", () => {
    test(
      "stored configs 1 - select attribute triangle_vertices and item 2",
      async () => {
        const dataStyleStore = useDataStyleStore("viewer_1");
        const dataStore = useDataStore();
        const surfaceIds = assertNonEmpty(await dataStore.getSurfacesGeodeIds(id));
        const surface_id = firstElement(surfaceIds);
        await dataStyleStore.setModelSurfacesRemotePolygonAttributeName(
          id,
          surfaceIds,
          "triangle_vertices",
        );
        await dataStyleStore.setModelSurfacesRemotePolygonAttributeItem(id, surfaceIds, 2);

        expect(dataStyleStore.modelSurfacesRemotePolygonAttributeName(id, surface_id)).toBe(
          "triangle_vertices",
        );
        expect(dataStyleStore.modelSurfacesRemotePolygonAttributeItem(id, surface_id)).toBe(2);
      },
      TEST_TIMEOUT_MS,
    );

    test(
      "stored configs 2 - set range and colormap",
      async () => {
        const dataStyleStore = useDataStyleStore("viewer_1");
        const dataStore = useDataStore();
        const surfaceIds = assertNonEmpty(await dataStore.getSurfacesGeodeIds(id));
        const surface_id = firstElement(surfaceIds);
        await dataStyleStore.setModelSurfacesRemotePolygonAttributeRange(
          id,
          surfaceIds,
          MINIMUM_RANGE,
          MAXIMUM_RANGE,
        );
        await dataStyleStore.setModelSurfacesRemotePolygonAttributeColorMap(
          id,
          surfaceIds,
          "budaS",
        );
        await sleep(SLEEP_MS);

        expect(
          dataStyleStore.modelSurfacesRemotePolygonAttributeRange(id, surface_id),
        ).toStrictEqual([MINIMUM_RANGE, MAXIMUM_RANGE]);
        expect(dataStyleStore.modelSurfacesRemotePolygonAttributeColorMap(id, surface_id)).toBe(
          "budaS",
        );
      },
      TEST_TIMEOUT_MS,
    );

    test(
      "stored configs 3 - select triangle_adjacents",
      async () => {
        const dataStyleStore = useDataStyleStore("viewer_1");
        const dataStore = useDataStore();
        const surfaceIds = assertNonEmpty(await dataStore.getSurfacesGeodeIds(id));
        const surface_id = firstElement(surfaceIds);
        await dataStyleStore.setModelSurfacesRemotePolygonAttributeName(
          id,
          surfaceIds,
          "triangle_adjacents",
        );
        await dataStyleStore.setModelSurfacesRemotePolygonAttributeItem(id, surfaceIds, 0);

        expect(dataStyleStore.modelSurfacesRemotePolygonAttributeName(id, surface_id)).toBe(
          "triangle_adjacents",
        );
        expect(dataStyleStore.modelSurfacesRemotePolygonAttributeItem(id, surface_id)).toBe(0);
      },
      TEST_TIMEOUT_MS,
    );

    test(
      "stored configs 4 - switch back to triangle_vertices and verify restoration",
      async () => {
        const dataStyleStore = useDataStyleStore("viewer_1");
        const dataStore = useDataStore();
        const surfaceIds = assertNonEmpty(await dataStore.getSurfacesGeodeIds(id));
        const surface_id = firstElement(surfaceIds);
        await dataStyleStore.setModelSurfacesRemotePolygonAttributeName(
          id,
          surfaceIds,
          "triangle_vertices",
        );

        expect(dataStyleStore.modelSurfacesRemotePolygonAttributeName(id, surface_id)).toBe(
          "triangle_vertices",
        );
        expect(dataStyleStore.modelSurfacesRemotePolygonAttributeItem(id, surface_id)).toBe(2);
        expect(
          dataStyleStore.modelSurfacesRemotePolygonAttributeRange(id, surface_id),
        ).toStrictEqual([MINIMUM_RANGE, MAXIMUM_RANGE]);
        expect(dataStyleStore.modelSurfacesRemotePolygonAttributeColorMap(id, surface_id)).toBe(
          "budaS",
        );
      },
      TEST_TIMEOUT_MS,
    );
  });
});
