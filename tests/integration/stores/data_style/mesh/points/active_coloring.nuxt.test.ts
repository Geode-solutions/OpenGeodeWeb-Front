// Third party imports
import { beforeAll, describe, expect, test } from "vitest";
import { nextTick } from "vue";

// Local imports
import { NO_DATA_RGB, lightRgb } from "@ogw_tests/integration/helpers/data_style/light";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import {
  default_vertex_attribute,
  file_name,
  geode_object,
} from "@ogw_tests/integration/helpers/data_style/mesh/points";
import { Status } from "@ogw_front/utils/status";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useLightMeshPointsColor } from "@ogw_internal/stores/data_style/light/mesh/points/color";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("mesh points", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
    // The light view draws the light viewable the back serves
    useFakeRenderWindow();
    await useHybridViewerStore().addItem(id);
  }, beforeAllTimeout);

  describe("points active coloring", () => {
    test("coloring color", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const coloringName = "constant";
      const result = dataStyleStore.setMeshPointsRemoteActiveColoring(id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.meshPointsRemoteActiveColoring(id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
      await nextTick();
      expect(useLightMeshPointsColor().meshPointsLightColor(id)).toStrictEqual(
        lightRgb(dataStyleStore.meshPointsRemoteColor(id)),
      );
    });

    test("coloring vertex", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      await dataStyleStore.setMeshPointsRemoteVertexAttributeName(id, default_vertex_attribute.name);
      const coloringName = "vertex";
      const result = dataStyleStore.setMeshPointsRemoteActiveColoring(id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.meshPointsRemoteActiveColoring(id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
      await nextTick();
      expect(useLightMeshPointsColor().meshPointsLightColor(id)).toStrictEqual(NO_DATA_RGB);
    });
  });
});
