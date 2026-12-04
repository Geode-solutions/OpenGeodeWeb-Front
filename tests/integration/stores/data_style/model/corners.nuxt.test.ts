// Local imports
import {
  MAXIMUM_RANGE,
  MINIMUM_RANGE,
  SLEEP_MS,
  file_name,
  geode_object,
  model_corners_schemas,
  sleep,
} from "@ogw_tests/integration/stores/data_style/model/corners_helpers";
// Third party imports
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { assertDefined, assertNonEmpty } from "@ogw_tests/utils";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import { Status } from "@ogw_front/utils/status";
import { cleanupBackend } from "@ogw_server/utils/cleanup";
import { isAttributeValid } from "@ogw_internal/stores/data_style/attribute_valid";
import { useDataStore } from "@ogw_front/stores/data";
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

  describe("corners vertex attribute", () => {
    test("coloring vertex attribute", () => {
      const attribute = {
        name: undefined,
        item: undefined,
        minimum: undefined,
        maximum: undefined,
        colorMap: undefined,
      };

      expect(isAttributeValid(attribute)).toBe(false);
    });

    test("coloring vertex attribute — no request until range+colormap set", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const cornerIds = assertNonEmpty(await dataStore.getCornersGeodeIds(id));
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      const result = dataStyleStore.setModelCornersVertexAttributeName(id, cornerIds, "points");

      expect(result).toBeInstanceOf(Promise);

      await result;
      await sleep(SLEEP_MS);

      // No request sent yet since minimum/maximum/colorMap are still undefined
      expect(spy).not.toHaveBeenCalled();

      for (const corner_id of cornerIds) {
        expect(dataStyleStore.modelCornersVertexAttributeName(id, corner_id)).toBe("points");
      }

      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("coloring vertex attribute — request sent when all params defined", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const cornerIds = assertNonEmpty(await dataStore.getCornersGeodeIds(id));
      const corner_block_ids = await dataStore.getMeshComponentsBlockIds(id, cornerIds);
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      await dataStyleStore.setModelCornersVertexAttributeName(id, cornerIds, "points");
      await dataStyleStore.setModelCornersVertexAttributeRange(
        id,
        cornerIds,
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      );
      await dataStyleStore.setModelCornersVertexAttributeColorMap(id, cornerIds, "budaS");
      await sleep(SLEEP_MS);
      const lastCall = assertDefined(spy.mock.calls.at(-1));

      expect(lastCall[0].schema).toStrictEqual(model_corners_schemas.attribute.vertex.attribute);
      expect(lastCall[0].params).toStrictEqual(
        expect.objectContaining({
          id,
          block_ids: corner_block_ids,
          name: "points",
          item: 0,
          minimum: MINIMUM_RANGE,
          maximum: MAXIMUM_RANGE,
          no_data_color: DEFAULT_NO_DATA_COLOR,
        }),
      );
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("stored configs 1 - select attribute points and item 2", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const dataStore = useDataStore();
      const cornerIds = assertNonEmpty(await dataStore.getCornersGeodeIds(id));
      const corner_id = assertDefined(cornerIds[0]);
      await dataStyleStore.setModelCornersVertexAttributeName(id, cornerIds, "points");
      await dataStyleStore.setModelCornersVertexAttributeItem(id, cornerIds, 2);

      expect(dataStyleStore.modelCornersVertexAttributeName(id, corner_id)).toBe("points");
      expect(dataStyleStore.modelCornersVertexAttributeItem(id, corner_id)).toBe(2);
    });

    test("stored configs 2 - set range and colormap", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const dataStore = useDataStore();
      const cornerIds = assertNonEmpty(await dataStore.getCornersGeodeIds(id));
      const corner_id = assertDefined(cornerIds[0]);
      await dataStyleStore.setModelCornersVertexAttributeRange(
        id,
        cornerIds,
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      );
      await dataStyleStore.setModelCornersVertexAttributeColorMap(id, cornerIds, "budaS");
      await sleep(SLEEP_MS);

      expect(dataStyleStore.modelCornersVertexAttributeRange(id, corner_id)).toStrictEqual([
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      ]);
      expect(dataStyleStore.modelCornersVertexAttributeColorMap(id, corner_id)).toBe("budaS");
    });

    test("stored configs 3 - select unique_vertices", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const dataStore = useDataStore();
      const cornerIds = assertNonEmpty(await dataStore.getCornersGeodeIds(id));
      const corner_id = assertDefined(cornerIds[0]);
      await dataStyleStore.setModelCornersVertexAttributeName(id, cornerIds, "unique_vertices");
      await dataStyleStore.setModelCornersVertexAttributeItem(id, cornerIds, 0);

      expect(dataStyleStore.modelCornersVertexAttributeName(id, corner_id)).toBe("unique_vertices");
      expect(dataStyleStore.modelCornersVertexAttributeItem(id, corner_id)).toBe(0);
    });

    test("stored configs 4 - switch back to points and verify restoration", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const dataStore = useDataStore();
      const cornerIds = assertNonEmpty(await dataStore.getCornersGeodeIds(id));
      const corner_id = assertDefined(cornerIds[0]);
      await dataStyleStore.setModelCornersVertexAttributeName(id, cornerIds, "points");

      expect(dataStyleStore.modelCornersVertexAttributeName(id, corner_id)).toBe("points");
      expect(dataStyleStore.modelCornersVertexAttributeItem(id, corner_id)).toBe(2);
      expect(dataStyleStore.modelCornersVertexAttributeRange(id, corner_id)).toStrictEqual([
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      ]);
      expect(dataStyleStore.modelCornersVertexAttributeColorMap(id, corner_id)).toBe("budaS");
    });
  });

  describe("corner style", () => {
    test("corners apply style", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const result = dataStyleStore.applyModelCornersStyle(id);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(viewerStore.status).toBe(Status.CONNECTED);
    });
  });

  describe("corner component active coloring", () => {
    test("coloring color", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const corner_ids = await dataStore.getCornersGeodeIds(id);
      const corner_id = assertDefined(corner_ids[0]);
      const coloringName = "constant";
      const result = dataStyleStore.setModelComponentActiveColoring(id, corner_id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.modelCornerActiveColoring(id, corner_id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("coloring vertex", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const corner_ids = await dataStore.getCornersGeodeIds(id);
      const corner_id = assertDefined(corner_ids[0]);
      await dataStyleStore.setModelCornersVertexAttributeName(id, [corner_id], "points");
      const coloringName = "vertex";
      const result = dataStyleStore.setModelComponentActiveColoring(id, corner_id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.modelCornerActiveColoring(id, corner_id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });
  });
});
