// Third party imports
import { beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import {
  MAXIMUM_RANGE,
  MINIMUM_RANGE,
  SLEEP_MS,
  TEST_TIMEOUT_MS,
  file_name,
  geode_object,
} from "@ogw_tests/integration/helpers/data_style/model/common";
import {
  MAX_RANGE_TEST_VALUE,
  model_surfaces_schemas,
} from "@ogw_tests/integration/helpers/data_style/model/surfaces";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import { Status } from "@ogw_front/utils/status";
import { assertNonEmpty } from "@ogw_tests/utils";
import { firstElement } from "@ogw_tests/integration/helpers/arrays";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { isAttributeValid } from "@ogw_internal/stores/data_style/remote/attribute_valid";
import { sleep } from "@ogw_tests/integration/helpers/timing";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("model surfaces", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  describe("surfaces polygon attribute", () => {
    test(
      "coloring polygon attribute — guard on missing parameters",
      () => {
        expect(
          isAttributeValid({
            name: "triangle_vertices",
            item: 0,
            minimum: undefined,
            maximum: undefined,
            colorMap: undefined,
          }),
        ).toBe(false);
      },
      TEST_TIMEOUT_MS,
    );

    test(
      "coloring polygon attribute — direct set with full object",
      async () => {
        const dataStyleStore = useDataStyleStore("viewer_1");
        const viewerStore = useViewerStore();
        const dataStore = useDataStore();
        const surfaceIds = assertNonEmpty(await dataStore.getSurfacesGeodeIds(id));
        const surface_viewer_ids = await dataStore.getMeshComponentsBlockIds(id, surfaceIds);
        const spy = vi.spyOn(viewerStore, "request");
        spy.mockClear();
        const polygon_attribute = {
          name: "triangle_vertices",
          item: 0,
          minimum: MINIMUM_RANGE,
          maximum: MAXIMUM_RANGE,
          colorMap: "batlow",
        };
        const result = dataStyleStore.setModelSurfacesRemotePolygonAttribute(
          id,
          surfaceIds,
          polygon_attribute,
        );

        expect(result).toBeInstanceOf(Promise);

        await result;
        await sleep(SLEEP_MS);
        const schema = model_surfaces_schemas.attribute.polygon.attribute;
        const points = getRGBPointsFromPreset(polygon_attribute.colorMap);
        const params = {
          viewer_id: "viewer_1",
          id,
          block_ids: surface_viewer_ids,
          name: polygon_attribute.name,
          item: polygon_attribute.item,
          points,
          minimum: polygon_attribute.minimum,
          maximum: polygon_attribute.maximum,
          no_data_color: DEFAULT_NO_DATA_COLOR,
        };

        expect(spy).toHaveBeenCalledWith({ schema, params });

        const surface_id = firstElement(surfaceIds);

        expect(dataStyleStore.modelSurfacesRemotePolygonAttributeName(id, surface_id)).toBe(
          polygon_attribute.name,
        );
        expect(viewerStore.status).toBe(Status.CONNECTED);
      },
      TEST_TIMEOUT_MS,
    );

    test(
      "coloring polygon attribute — item switching and stored configs restore",
      async () => {
        const dataStyleStore = useDataStyleStore("viewer_1");
        const dataStore = useDataStore();
        const surfaceIds = assertNonEmpty(await dataStore.getSurfacesGeodeIds(id));
        const surface_id = firstElement(surfaceIds);

        await dataStyleStore.setModelSurfacesRemotePolygonAttribute(id, surfaceIds, {
          name: "triangle_vertices",
          item: 0,
          minimum: MINIMUM_RANGE,
          maximum: MAXIMUM_RANGE,
          colorMap: "batlow",
        });

        await dataStyleStore.setModelSurfacesRemotePolygonAttributeItem(id, surfaceIds, 1);
        await dataStyleStore.setModelSurfacesRemotePolygonAttributeRange(
          id,
          surfaceIds,
          0,
          MAX_RANGE_TEST_VALUE,
        );
        await dataStyleStore.setModelSurfacesRemotePolygonAttributeColorMap(
          id,
          surfaceIds,
          "berlin",
        );

        expect(dataStyleStore.modelSurfacesRemotePolygonAttributeItem(id, surface_id)).toBe(1);
        expect(
          dataStyleStore.modelSurfacesRemotePolygonAttributeRange(id, surface_id),
        ).toStrictEqual([0, MAX_RANGE_TEST_VALUE]);
        expect(dataStyleStore.modelSurfacesRemotePolygonAttributeColorMap(id, surface_id)).toBe(
          "berlin",
        );

        await dataStyleStore.setModelSurfacesRemotePolygonAttributeItem(id, surfaceIds, 0);

        expect(dataStyleStore.modelSurfacesRemotePolygonAttributeItem(id, surface_id)).toBe(0);
        expect(
          dataStyleStore.modelSurfacesRemotePolygonAttributeRange(id, surface_id),
        ).toStrictEqual([MINIMUM_RANGE, MAXIMUM_RANGE]);
        // oxlint-disable-next-line max-expects
        expect(dataStyleStore.modelSurfacesRemotePolygonAttributeColorMap(id, surface_id)).toBe(
          "batlow",
        );
      },
      TEST_TIMEOUT_MS,
    );
  });
});
