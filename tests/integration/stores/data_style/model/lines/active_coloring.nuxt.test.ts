// Third party imports
import { beforeAll, describe, expect, test } from "vitest";
import { nextTick } from "vue";

// Local imports
import { NO_DATA_RGB, lightRgb } from "@ogw_tests/integration/helpers/data_style/light";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { file_name, geode_object } from "@ogw_tests/integration/helpers/data_style/model/common";
import { Status } from "@ogw_front/utils/status";
import { assertDefined } from "@ogw_tests/utils";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useLightModelTypeColor } from "@ogw_internal/stores/data_style/light/model/common_color";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("model lines", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
    // The light view draws the light viewable the back serves
    useFakeRenderWindow();
    await useHybridViewerStore().addItem(id);
  }, beforeAllTimeout);

  describe("line component active coloring", () => {
    test("coloring color", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const line_ids = await dataStore.getLinesGeodeIds(id);
      const line_id = assertDefined(line_ids[0]);
      const coloringName = "constant";
      const result = dataStyleStore.setModelComponentRemoteActiveColoring(id, line_id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.modelLineRemoteActiveColoring(id, line_id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);

      await nextTick();
      expect(useLightModelTypeColor().modelComponentLightColor(id, line_id)).toStrictEqual(
        lightRgb(dataStyleStore.modelLineRemoteColor(id, line_id)),
      );
    });

    test("coloring vertex", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const line_ids = await dataStore.getLinesGeodeIds(id);
      const line_id = assertDefined(line_ids[0]);
      await dataStyleStore.setModelLinesRemoteVertexAttributeName(id, [line_id], "points");
      const coloringName = "vertex";
      const result = dataStyleStore.setModelComponentRemoteActiveColoring(id, line_id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.modelLineRemoteActiveColoring(id, line_id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);

      await nextTick();
      expect(useLightModelTypeColor().modelComponentLightColor(id, line_id)).toStrictEqual(
        NO_DATA_RGB,
      );
    });

    test("coloring edge", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const line_ids = await dataStore.getLinesGeodeIds(id);
      const line_id = assertDefined(line_ids[0]);
      await dataStyleStore.setModelLinesRemoteEdgeAttributeName(id, [line_id], "test_attribute");
      const coloringName = "edge";
      const result = dataStyleStore.setModelComponentRemoteActiveColoring(id, line_id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.modelLineRemoteActiveColoring(id, line_id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);

      await nextTick();
      expect(useLightModelTypeColor().modelComponentLightColor(id, line_id)).toStrictEqual(
        NO_DATA_RGB,
      );
    });
  });
});
