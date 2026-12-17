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
import { assertDefined, assertNonEmpty } from "@ogw_tests/utils";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import { Status } from "@ogw_front/utils/status";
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

  describe("surfaces vertex attribute", () => {
    test(
      "coloring vertex attribute",
      () => {
        expect(
          isAttributeValid({
            name: "points",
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
      "coloring vertex attribute — direct set with full object",
      async () => {
        const dataStyleStore = useDataStyleStore("viewer_1");
        const viewerStore = useViewerStore();
        const dataStore = useDataStore();
        const surfaceIds = assertNonEmpty(await dataStore.getSurfacesGeodeIds(id));
        const surface_viewer_ids = await dataStore.getMeshComponentsBlockIds(id, surfaceIds);
        const spy = vi.spyOn(viewerStore, "request");
        spy.mockClear();
        const vertex_attribute = {
          name: "points",
          item: 0,
          minimum: MINIMUM_RANGE,
          maximum: MAXIMUM_RANGE,
          colorMap: "batlow",
        };
        const result = dataStyleStore.setModelSurfacesRemoteVertexAttribute(
          id,
          surfaceIds,
          vertex_attribute,
        );

        expect(result).toBeInstanceOf(Promise);

        await result;
        await sleep(SLEEP_MS);
        const schema = model_surfaces_schemas.attribute.vertex.attribute;
        const points = getRGBPointsFromPreset(vertex_attribute.colorMap);
        const params = {
          viewer_id: "viewer_1",
          id,
          block_ids: surface_viewer_ids,
          name: vertex_attribute.name,
          item: vertex_attribute.item,
          points,
          minimum: vertex_attribute.minimum,
          maximum: vertex_attribute.maximum,
          no_data_color: DEFAULT_NO_DATA_COLOR,
        };

        expect(spy).toHaveBeenCalledWith({ schema, params });

        const surface_id = firstElement(surfaceIds);

        expect(dataStyleStore.modelSurfacesRemoteVertexAttributeName(id, surface_id)).toBe(
          vertex_attribute.name,
        );
        expect(viewerStore.status).toBe(Status.CONNECTED);
      },
      TEST_TIMEOUT_MS,
    );

    test(
      "coloring vertex attribute — item switching and stored configs restore",
      async () => {
        const dataStyleStore = useDataStyleStore("viewer_1");
        const dataStore = useDataStore();
        const surfaceIds = assertNonEmpty(await dataStore.getSurfacesGeodeIds(id));
        const surface_id = firstElement(surfaceIds);

        await dataStyleStore.setModelSurfacesRemoteVertexAttribute(id, surfaceIds, {
          name: "points",
          item: 0,
          minimum: MINIMUM_RANGE,
          maximum: MAXIMUM_RANGE,
          colorMap: "batlow",
        });

        await dataStyleStore.setModelSurfacesRemoteVertexAttributeItem(id, surfaceIds, 1);
        await dataStyleStore.setModelSurfacesRemoteVertexAttributeRange(
          id,
          surfaceIds,
          0,
          MAX_RANGE_TEST_VALUE,
        );
        await dataStyleStore.setModelSurfacesRemoteVertexAttributeColorMap(
          id,
          surfaceIds,
          "berlin",
        );

        expect(dataStyleStore.modelSurfacesRemoteVertexAttributeItem(id, surface_id)).toBe(1);
        expect(
          dataStyleStore.modelSurfacesRemoteVertexAttributeRange(id, surface_id),
        ).toStrictEqual([0, MAX_RANGE_TEST_VALUE]);
        expect(dataStyleStore.modelSurfacesRemoteVertexAttributeColorMap(id, surface_id)).toBe(
          "berlin",
        );

        await dataStyleStore.setModelSurfacesRemoteVertexAttributeItem(id, surfaceIds, 0);

        expect(dataStyleStore.modelSurfacesRemoteVertexAttributeItem(id, surface_id)).toBe(0);
        expect(
          dataStyleStore.modelSurfacesRemoteVertexAttributeRange(id, surface_id),
        ).toStrictEqual([MINIMUM_RANGE, MAXIMUM_RANGE]);
        // oxlint-disable-next-line max-expects
        expect(dataStyleStore.modelSurfacesRemoteVertexAttributeColorMap(id, surface_id)).toBe(
          "batlow",
        );
      },
      TEST_TIMEOUT_MS,
    );

    test(
      "coloring vertex attribute — request sent when all params defined",
      async () => {
        const dataStyleStore = useDataStyleStore("viewer_1");
        const viewerStore = useViewerStore();
        const dataStore = useDataStore();
        const surfaceIds = assertNonEmpty(await dataStore.getSurfacesGeodeIds(id));
        const surface_viewer_ids = await dataStore.getMeshComponentsBlockIds(id, surfaceIds);
        const spy = vi.spyOn(viewerStore, "request");
        spy.mockClear();
        await dataStyleStore.setModelSurfacesRemoteVertexAttributeName(id, surfaceIds, "points");
        await dataStyleStore.setModelSurfacesRemoteVertexAttributeRange(
          id,
          surfaceIds,
          MINIMUM_RANGE,
          MAXIMUM_RANGE,
        );
        await dataStyleStore.setModelSurfacesRemoteVertexAttributeColorMap(id, surfaceIds, "budaS");
        await sleep(SLEEP_MS);
        const lastCall = assertDefined(spy.mock.calls.at(-1), "Expected spy to have been called");

        expect(lastCall[0].schema).toStrictEqual(model_surfaces_schemas.attribute.vertex.attribute);
        expect(lastCall[0].params).toStrictEqual(
          expect.objectContaining({
            id,
            block_ids: surface_viewer_ids,
            name: "points",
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
