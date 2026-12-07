// Third party imports
import { beforeAll, describe, expect, test } from "vitest";
import { nextTick } from "vue";

// Local imports
import { NO_DATA_RGB, lightRgb } from "@ogw_tests/integration/helpers/data_style/light";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import {
  default_cell_attribute,
  default_vertex_attribute,
  file_name,
  geode_object,
} from "@ogw_tests/integration/helpers/data_style/mesh/cells";
import { Status } from "@ogw_front/utils/status";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useLightMeshCellsColor } from "@ogw_internal/stores/data_style/light/mesh/cells/color";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("mesh cells", () => {
  beforeAll(async () => {
    id = "";
    ({ id } = await setupIntegrationTests(file_name, geode_object));
    // The light view draws the light viewable the back serves
    useFakeRenderWindow();
    await useHybridViewerStore().addItem(id);
  }, beforeAllTimeout);

  describe("cells active coloring", () => {
    test("coloring color", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const coloringName = "constant";
      const result = dataStyleStore.setMeshCellsRemoteActiveColoring(id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.meshCellsRemoteActiveColoring(id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
      await nextTick();
      expect(useLightMeshCellsColor().meshCellsLightColor(id)).toStrictEqual(
        lightRgb(dataStyleStore.meshCellsRemoteColor(id)),
      );
    });

    test("coloring vertex", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      await dataStyleStore.setMeshCellsRemoteVertexAttribute(id, {
        name: default_vertex_attribute.name,
        item: default_vertex_attribute.item,
        minimum: default_vertex_attribute.range[0],
        maximum: default_vertex_attribute.range[1],
        colorMap: "batlow",
      });
      const coloringName = "vertex";
      const result = dataStyleStore.setMeshCellsRemoteActiveColoring(id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.meshCellsRemoteActiveColoring(id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
      await nextTick();
      expect(useLightMeshCellsColor().meshCellsLightColor(id)).toStrictEqual(NO_DATA_RGB);
    });

    test("coloring cell", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      await dataStyleStore.setMeshCellsRemoteCellAttributeName(id, default_cell_attribute.name);
      const coloringName = "cell";
      const result = dataStyleStore.setMeshCellsRemoteActiveColoring(id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.meshCellsRemoteActiveColoring(id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
      await nextTick();
      expect(useLightMeshCellsColor().meshCellsLightColor(id)).toStrictEqual(NO_DATA_RGB);
    });
  });
});
