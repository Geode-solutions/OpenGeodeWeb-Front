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

describe("model corners", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
    // The light view draws the light viewable the back serves
    useFakeRenderWindow();
    await useHybridViewerStore().addItem(id);
  }, beforeAllTimeout);

  describe("corner component active coloring", () => {
    test("coloring color", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const corner_ids = await dataStore.getCornersGeodeIds(id);
      const corner_id = assertDefined(corner_ids[0]);
      const coloringName = "constant";
      const result = dataStyleStore.setModelComponentRemoteActiveColoring(id, corner_id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.modelCornerRemoteActiveColoring(id, corner_id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);

      await nextTick();
      expect(useLightModelTypeColor().modelComponentLightColor(id, corner_id)).toStrictEqual(
        lightRgb(dataStyleStore.modelCornerRemoteColor(id, corner_id)),
      );
    });

    test("coloring vertex", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const corner_ids = await dataStore.getCornersGeodeIds(id);
      const corner_id = assertDefined(corner_ids[0]);
      await dataStyleStore.setModelCornersRemoteVertexAttributeName(id, [corner_id], "points");
      const coloringName = "vertex";
      const result = dataStyleStore.setModelComponentRemoteActiveColoring(id, corner_id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.modelCornerRemoteActiveColoring(id, corner_id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);

      await nextTick();
      expect(useLightModelTypeColor().modelComponentLightColor(id, corner_id)).toStrictEqual(
        NO_DATA_RGB,
      );
    });
  });
});
