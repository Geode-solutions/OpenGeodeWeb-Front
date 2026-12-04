// Third party imports
import { afterAll, beforeAll, describe, expect, test } from "vitest";

// Local imports
import {
  SLEEP_MS,
  file_name,
  geode_object,
  sleep,
} from "@ogw_tests/integration/helpers/data_style/model/common";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { assertDefined } from "@ogw_tests/utils";
import { cleanupBackend } from "@ogw_server/utils/cleanup";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";

let id = "";
let projectFolderPath = "";

describe("model", () => {
  beforeAll(async () => {
    ({ id, projectFolderPath } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  afterAll(async () => {
    await cleanupBackend(projectFolderPath);
  });

  describe("model color inheritance", () => {
    test("inheritance workflow model > surfaces > surface", async () => {
      const dataStyleStore = useDataStyleStore();
      const dataStore = useDataStore();

      const surface_ids = await dataStore.getSurfacesGeodeIds(id);
      const surface_id = assertDefined(surface_ids[0]);

      const red = { red: 255, green: 0, blue: 0, alpha: 1 };
      const green = { red: 0, green: 255, blue: 0, alpha: 1 };
      const blue = { red: 0, green: 0, blue: 255, alpha: 1 };

      await dataStyleStore.mutateStyle(id, {
        coloring: { constant: red, active: "constant" },
      });
      await dataStyleStore.setModelComponentsColor(id, surface_ids, red);
      await sleep(SLEEP_MS);

      await dataStyleStore.setModelComponentTypeColor(id, "Surface", green);
      await sleep(SLEEP_MS);

      await dataStyleStore.setModelSurfacesColor(id, [surface_id], blue);
      await sleep(SLEEP_MS);

      expect(dataStyleStore.getModelColor(id)).toStrictEqual(red);
      expect(dataStyleStore.modelComponentTypeColor(id, "Surface")).toStrictEqual(green);
      expect(dataStyleStore.modelSurfaceColor(id, surface_id)).toStrictEqual(blue);
    });
  });
});
