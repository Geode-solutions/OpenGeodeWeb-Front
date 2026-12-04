// Third party imports
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import {
  default_cell_attribute,
  file_name,
  geode_object,
  mesh_cells_schemas,
  range,
} from "@ogw_tests/integration/helpers/data_style/mesh/cells";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import { Status } from "@ogw_front/utils/status";
import { cleanupBackend } from "@ogw_server/utils/cleanup";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";
let projectFolderPath = "";

describe("mesh cells", () => {
  beforeAll(async () => {
    id = "";
    projectFolderPath = "";
    ({ id, projectFolderPath } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  afterAll(async () => {
    await cleanupBackend(projectFolderPath);
  });

  describe("cells cell attribute", () => {
    test("coloring cell attribute", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const spy = vi.spyOn(viewerStore, "request");
      const cell_attribute = {
        name: default_cell_attribute.name,
        item: default_cell_attribute.item,
        minimum: range[0],
        maximum: range[1],
        colorMap: "batlow",
      };
      const result = dataStyleStore.setMeshCellsCellAttribute(id, cell_attribute);

      expect(result).toBeInstanceOf(Promise);

      await result;
      const schema = mesh_cells_schemas.attribute.cell.attribute;
      const points = getRGBPointsFromPreset(cell_attribute.colorMap);
      const params = {
        id,
        name: cell_attribute.name,
        item: cell_attribute.item,
        points,
        minimum: cell_attribute.minimum,
        maximum: cell_attribute.maximum,
        no_data_color: DEFAULT_NO_DATA_COLOR,
      };

      expect(spy).toHaveBeenCalledWith({ schema, params });
      expect(dataStyleStore.meshCellsCellAttributeName(id)).toBe(cell_attribute.name);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("stored configs 1 - select attribute RGB_data and item 2", async () => {
      const dataStyleStore = useDataStyleStore();
      const cell_attribute = { name: "RGB_data", item: 2 };
      await dataStyleStore.setMeshCellsCellAttributeName(id, cell_attribute.name);
      await dataStyleStore.setMeshCellsCellAttributeItem(id, cell_attribute.item);

      expect(dataStyleStore.meshCellsCellAttributeName(id)).toBe(cell_attribute.name);
      expect(dataStyleStore.meshCellsCellAttributeItem(id)).toBe(cell_attribute.item);
    });

    test("stored configs 2 - set range and colormap", async () => {
      const dataStyleStore = useDataStyleStore();
      await dataStyleStore.setMeshCellsCellAttributeRange(id, range[0], range[1]);
      await dataStyleStore.setMeshCellsCellAttributeColorMap(id, "budaS");

      expect(dataStyleStore.meshCellsCellAttributeRange(id)).toStrictEqual(range);
      expect(dataStyleStore.meshCellsCellAttributeColorMap(id)).toBe("budaS");
    });

    test("stored configs 3 - select dummy_attribute", async () => {
      const dataStyleStore = useDataStyleStore();
      await dataStyleStore.setMeshCellsCellAttributeName(id, "dummy_attribute");
      await dataStyleStore.setMeshCellsCellAttributeItem(id, 0);

      expect(dataStyleStore.meshCellsCellAttributeName(id)).toBe("dummy_attribute");
      expect(dataStyleStore.meshCellsCellAttributeItem(id)).toBe(0);
    });

    test("stored configs 4 - switch back to RGB_data and verify restoration", async () => {
      const dataStyleStore = useDataStyleStore();
      const cell_attribute = { name: "RGB_data", item: 2 };
      await dataStyleStore.setMeshCellsCellAttributeName(id, cell_attribute.name);

      expect(dataStyleStore.meshCellsCellAttributeName(id)).toBe(cell_attribute.name);
      expect(dataStyleStore.meshCellsCellAttributeItem(id)).toBe(cell_attribute.item);
      expect(dataStyleStore.meshCellsCellAttributeRange(id)).toStrictEqual(range);
      expect(dataStyleStore.meshCellsCellAttributeColorMap(id)).toBe("budaS");
    });
  });
});
