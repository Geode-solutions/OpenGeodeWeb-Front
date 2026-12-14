// Third party imports
import { beforeAll, describe, expect, test, vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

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
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import { Status } from "@ogw_front/utils/status";
import { assertNonEmpty } from "@ogw_tests/utils";
import { firstElement } from "@ogw_tests/integration/helpers/arrays";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { sleep } from "@ogw_tests/integration/helpers/timing";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const model_lines_points_schemas = viewer_schemas.opengeodeweb_viewer.model.lines.points;
const POINTS_SIZE = 8;

let id = "";

describe("model lines points", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  test(
    "lines points visibility and size",
    async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const line_ids = await dataStore.getLinesGeodeIds(id);
      const block_ids = await dataStore.getMeshComponentsBlockIds(id, line_ids);
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      await dataStyleStore.setModelLinesPointsRemoteVisibility(id, line_ids, true);
      await dataStyleStore.setModelLinesPointsRemoteSize(id, line_ids, POINTS_SIZE);
      await sleep(SLEEP_MS);

      expect(spy).toHaveBeenCalledWith(
        {
          schema: model_lines_points_schemas.visibility,
          params: { viewer_id: "viewer_1", id, block_ids, visibility: true },
        },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(spy).toHaveBeenCalledWith(
        {
          schema: model_lines_points_schemas.size,
          params: { viewer_id: "viewer_1", id, block_ids, size: POINTS_SIZE },
        },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );

      for (const line_id of line_ids) {
        expect(dataStyleStore.modelLinePointsRemoteVisibility(id, line_id)).toBe(true);
        expect(dataStyleStore.modelLinePointsRemoteSize(id, line_id)).toBe(POINTS_SIZE);
      }

      expect(viewerStore.status).toBe(Status.CONNECTED);
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "single line points color with opacity",
    async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const line_id = firstElement(await dataStore.getLinesGeodeIds(id));
      const block_ids = await dataStore.getMeshComponentsBlockIds(id, [line_id]);
      const color = { red: 255, green: 0, blue: 0, alpha: 0.5 };
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      await dataStyleStore.setModelLinesPointsRemoteColor(id, [line_id], color);
      await sleep(SLEEP_MS);

      expect(spy).toHaveBeenCalledWith(
        {
          schema: model_lines_points_schemas.color,
          params: { viewer_id: "viewer_1", id, block_ids, color },
        },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(dataStyleStore.modelLinePointsRemoteColor(id, line_id)).toStrictEqual(color);
      expect(dataStyleStore.modelLinePointsRemoteActiveColoring(id, line_id)).toBe("constant");
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "lines points vertex attribute",
    async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const lineIds = assertNonEmpty(await dataStore.getLinesGeodeIds(id));
      const block_ids = await dataStore.getMeshComponentsBlockIds(id, lineIds);
      const name = "points";
      const colorMap = "batlow";
      await dataStyleStore.setModelLinesPointsRemoteVertexAttributeName(id, lineIds, name);
      await dataStyleStore.setModelLinesPointsRemoteVertexAttributeColorMap(id, lineIds, colorMap);
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      await dataStyleStore.setModelLinesPointsRemoteVertexAttributeRange(
        id,
        lineIds,
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      );
      await sleep(SLEEP_MS);
      const params = {
        viewer_id: "viewer_1",
        id,
        block_ids,
        name,
        item: 0,
        points: [...getRGBPointsFromPreset(colorMap)],
        minimum: MINIMUM_RANGE,
        maximum: MAXIMUM_RANGE,
        no_data_color: DEFAULT_NO_DATA_COLOR,
      };

      expect(spy).toHaveBeenCalledWith(
        { schema: model_lines_points_schemas.attribute.vertex.attribute, params },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );

      const line_id = firstElement(lineIds);

      expect(dataStyleStore.modelLinePointsRemoteActiveColoring(id, line_id)).toBe("vertex");
      expect(dataStyleStore.modelLinePointsRemoteVertexAttributeName(id, line_id)).toBe(name);
    },
    TEST_TIMEOUT_MS,
  );
});
