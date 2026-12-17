// Third party imports
import { beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import {
  MAXIMUM_RANGE,
  MINIMUM_RANGE,
  SLEEP_MS,
  file_name,
  geode_object,
} from "@ogw_tests/integration/helpers/data_style/model/common";
import { assertDefined, assertNonEmpty } from "@ogw_tests/utils";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import { Status } from "@ogw_front/utils/status";
import { model_lines_schemas } from "@ogw_tests/integration/helpers/data_style/model/lines";
import { sleep } from "@ogw_tests/integration/helpers/timing";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("model lines", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  describe("lines edge attribute", () => {
    test("coloring edge attribute — no request until range+colormap set", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const lineIds = assertNonEmpty(await dataStore.getLinesGeodeIds(id));
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      const result = dataStyleStore.setModelLinesRemoteEdgeAttributeName(
        id,
        lineIds,
        "test_attribute",
      );

      expect(result).toBeInstanceOf(Promise);

      await result;
      await sleep(SLEEP_MS);

      // No request sent yet since minimum/maximum/colorMap are still undefined
      expect(spy).not.toHaveBeenCalled();

      for (const line_id of lineIds) {
        expect(dataStyleStore.modelLinesRemoteEdgeAttributeName(id, line_id)).toBe(
          "test_attribute",
        );
      }

      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("coloring edge attribute — request sent when all params defined", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const lineIds = assertNonEmpty(await dataStore.getLinesGeodeIds(id));
      const lines_viewer_ids = await dataStore.getMeshComponentsBlockIds(id, lineIds);
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      await dataStyleStore.setModelLinesRemoteEdgeAttributeName(id, lineIds, "test_attribute");
      await dataStyleStore.setModelLinesRemoteEdgeAttributeRange(
        id,
        lineIds,
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      );
      await dataStyleStore.setModelLinesRemoteEdgeAttributeColorMap(id, lineIds, "budaS");
      await sleep(SLEEP_MS);
      const lastCall = assertDefined(spy.mock.calls.at(-1));

      expect(lastCall[0].schema).toStrictEqual(model_lines_schemas.attribute.edge.attribute);
      expect(lastCall[0].params).toStrictEqual(
        expect.objectContaining({
          id,
          block_ids: lines_viewer_ids,
          name: "test_attribute",
          item: 0,
          minimum: MINIMUM_RANGE,
          maximum: MAXIMUM_RANGE,
          no_data_color: DEFAULT_NO_DATA_COLOR,
        }),
      );
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("stored configs 1 - select attribute edges and item 2", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const dataStore = useDataStore();
      const lineIds = assertNonEmpty(await dataStore.getLinesGeodeIds(id));
      const line_id = assertDefined(lineIds[0]);
      await dataStyleStore.setModelLinesRemoteEdgeAttributeName(id, lineIds, "edges");
      await dataStyleStore.setModelLinesRemoteEdgeAttributeItem(id, lineIds, 2);

      expect(dataStyleStore.modelLinesRemoteEdgeAttributeName(id, line_id)).toBe("edges");
      expect(dataStyleStore.modelLinesRemoteEdgeAttributeItem(id, line_id)).toBe(2);
    });

    test("stored configs 2 - set range and colormap", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const dataStore = useDataStore();
      const lineIds = assertNonEmpty(await dataStore.getLinesGeodeIds(id));
      const line_id = assertDefined(lineIds[0]);
      await dataStyleStore.setModelLinesRemoteEdgeAttributeRange(
        id,
        lineIds,
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      );
      await dataStyleStore.setModelLinesRemoteEdgeAttributeColorMap(id, lineIds, "budaS");
      await sleep(SLEEP_MS);

      expect(dataStyleStore.modelLinesRemoteEdgeAttributeRange(id, line_id)).toStrictEqual([
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      ]);
      expect(dataStyleStore.modelLinesRemoteEdgeAttributeColorMap(id, line_id)).toBe("budaS");
    });

    test("stored configs 3 - select dummy_attribute", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const dataStore = useDataStore();
      const lineIds = assertNonEmpty(await dataStore.getLinesGeodeIds(id));
      const line_id = assertDefined(lineIds[0]);
      await dataStyleStore.setModelLinesRemoteEdgeAttributeName(id, lineIds, "dummy_attribute");
      await dataStyleStore.setModelLinesRemoteEdgeAttributeItem(id, lineIds, 0);

      expect(dataStyleStore.modelLinesRemoteEdgeAttributeName(id, line_id)).toBe("dummy_attribute");
      expect(dataStyleStore.modelLinesRemoteEdgeAttributeItem(id, line_id)).toBe(0);
    });

    test("stored configs 4 - switch back to edges and verify restoration", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const dataStore = useDataStore();
      const lineIds = assertNonEmpty(await dataStore.getLinesGeodeIds(id));
      const line_id = assertDefined(lineIds[0]);
      await dataStyleStore.setModelLinesRemoteEdgeAttributeName(id, lineIds, "edges");

      expect(dataStyleStore.modelLinesRemoteEdgeAttributeName(id, line_id)).toBe("edges");
      expect(dataStyleStore.modelLinesRemoteEdgeAttributeItem(id, line_id)).toBe(2);
      expect(dataStyleStore.modelLinesRemoteEdgeAttributeRange(id, line_id)).toStrictEqual([
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      ]);
      expect(dataStyleStore.modelLinesRemoteEdgeAttributeColorMap(id, line_id)).toBe("budaS");
    });
  });
});
