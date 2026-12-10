// Third party imports
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { assertDefined, assertNonEmpty } from "@ogw_tests/utils";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import { Status } from "@ogw_front/utils/status";
import { cleanupBackend } from "@ogw_server/utils/cleanup";
import { firstElement } from "@ogw_tests/integration/helpers/arrays";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { isAttributeValid } from "@ogw_internal/stores/data_style/attribute_valid";
import { sleep } from "@ogw_tests/integration/helpers/timing";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const model_surfaces_schemas = viewer_schemas.opengeodeweb_viewer.model.surfaces;
const file_name = "test.og_brep";
const geode_object = "BRep";
const SLEEP_MS = 200;
const MINIMUM_RANGE = 10;
const MAXIMUM_RANGE = 20;
const MAX_RANGE_TEST_VALUE = 100;
const TEST_TIMEOUT_MS = 15_000;

let id = "";
let projectFolderPath = "";

describe("model surfaces polygon attribute", () => {
  beforeAll(async () => {
    ({ id, projectFolderPath } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  afterAll(async () => {
    await cleanupBackend(projectFolderPath);
  });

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
        const dataStyleStore = useDataStyleStore();
        const viewerStore = useViewerStore();
        const dataStore = useDataStore();
        const surfaceIds = assertNonEmpty(await dataStore.getSurfacesGeodeIds(id));
        const surface_viewer_ids = await dataStore.getMeshComponentsViewerIds(id, surfaceIds);
        const spy = vi.spyOn(viewerStore, "request");
        spy.mockClear();
        const polygon_attribute = {
          name: "triangle_vertices",
          item: 0,
          minimum: MINIMUM_RANGE,
          maximum: MAXIMUM_RANGE,
          colorMap: "batlow",
        };
        const result = dataStyleStore.setModelSurfacesPolygonAttribute(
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

        expect(dataStyleStore.modelSurfacesPolygonAttributeName(id, surface_id)).toBe(
          polygon_attribute.name,
        );
        expect(viewerStore.status).toBe(Status.CONNECTED);
      },
      TEST_TIMEOUT_MS,
    );

    test(
      "coloring polygon attribute — item switching and stored configs restore",
      async () => {
        const dataStyleStore = useDataStyleStore();
        const dataStore = useDataStore();
        const surfaceIds = assertNonEmpty(await dataStore.getSurfacesGeodeIds(id));
        const surface_id = firstElement(surfaceIds);

        await dataStyleStore.setModelSurfacesPolygonAttribute(id, surfaceIds, {
          name: "triangle_vertices",
          item: 0,
          minimum: MINIMUM_RANGE,
          maximum: MAXIMUM_RANGE,
          colorMap: "batlow",
        });

        await dataStyleStore.setModelSurfacesPolygonAttributeItem(id, surfaceIds, 1);
        await dataStyleStore.setModelSurfacesPolygonAttributeRange(
          id,
          surfaceIds,
          0,
          MAX_RANGE_TEST_VALUE,
        );
        await dataStyleStore.setModelSurfacesPolygonAttributeColorMap(id, surfaceIds, "berlin");

        expect(dataStyleStore.modelSurfacesPolygonAttributeItem(id, surface_id)).toBe(1);
        expect(dataStyleStore.modelSurfacesPolygonAttributeRange(id, surface_id)).toStrictEqual([
          0,
          MAX_RANGE_TEST_VALUE,
        ]);
        expect(dataStyleStore.modelSurfacesPolygonAttributeColorMap(id, surface_id)).toBe("berlin");

        await dataStyleStore.setModelSurfacesPolygonAttributeItem(id, surfaceIds, 0);

        expect(dataStyleStore.modelSurfacesPolygonAttributeItem(id, surface_id)).toBe(0);
        expect(dataStyleStore.modelSurfacesPolygonAttributeRange(id, surface_id)).toStrictEqual([
          MINIMUM_RANGE,
          MAXIMUM_RANGE,
        ]);
        // oxlint-disable-next-line max-expects
        expect(dataStyleStore.modelSurfacesPolygonAttributeColorMap(id, surface_id)).toBe("batlow");
      },
      TEST_TIMEOUT_MS,
    );

    test(
      "coloring polygon attribute — no request until range+colormap set",
      async () => {
        const dataStyleStore = useDataStyleStore();
        const viewerStore = useViewerStore();
        const dataStore = useDataStore();
        const surfaceIds = assertNonEmpty(await dataStore.getSurfacesGeodeIds(id));
        const spy = vi.spyOn(viewerStore, "request");
        spy.mockClear();
        const result = dataStyleStore.setModelSurfacesPolygonAttributeName(
          id,
          surfaceIds,
          "test_attribute",
        );

        expect(result).toBeInstanceOf(Promise);

        await result;
        await sleep(SLEEP_MS);

        // No request sent yet since minimum/maximum/colorMap are still undefined
        expect(spy).not.toHaveBeenCalled();

        for (const surface_id of surfaceIds) {
          expect(dataStyleStore.modelSurfacesPolygonAttributeName(id, surface_id)).toBe(
            "test_attribute",
          );
        }

        expect(viewerStore.status).toBe(Status.CONNECTED);
      },
      TEST_TIMEOUT_MS,
    );

    test(
      "coloring polygon attribute — request sent when all params defined",
      async () => {
        const dataStyleStore = useDataStyleStore();
        const viewerStore = useViewerStore();
        const dataStore = useDataStore();
        const surfaceIds = assertNonEmpty(await dataStore.getSurfacesGeodeIds(id));
        const surface_viewer_ids = await dataStore.getMeshComponentsViewerIds(id, surfaceIds);
        const spy = vi.spyOn(viewerStore, "request");
        spy.mockClear();
        await dataStyleStore.setModelSurfacesPolygonAttributeName(id, surfaceIds, "test_attribute");
        await dataStyleStore.setModelSurfacesPolygonAttributeRange(
          id,
          surfaceIds,
          MINIMUM_RANGE,
          MAXIMUM_RANGE,
        );
        await dataStyleStore.setModelSurfacesPolygonAttributeColorMap(id, surfaceIds, "budaS");
        await sleep(SLEEP_MS);
        const lastCall = assertDefined(spy.mock.calls.at(-1), "Expected spy to have been called");

        expect(lastCall[0].schema).toStrictEqual(
          model_surfaces_schemas.attribute.polygon.attribute,
        );
        expect(lastCall[0].params).toStrictEqual(
          expect.objectContaining({
            id,
            block_ids: surface_viewer_ids,
            name: "test_attribute",
            item: 0,
            minimum: MINIMUM_RANGE,
            maximum: MAXIMUM_RANGE,
          }),
        );
        expect(viewerStore.status).toBe(Status.CONNECTED);
      },
      TEST_TIMEOUT_MS,
    );
  });
});
