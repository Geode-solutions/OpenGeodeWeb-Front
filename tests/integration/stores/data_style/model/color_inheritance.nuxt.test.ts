// Third party imports
import { beforeAll, describe, expect, test } from "vitest";
import { nextTick } from "vue";

// Local imports
import {
  SLEEP_MS,
  file_name,
  geode_object,
  sleep,
} from "@ogw_tests/integration/helpers/data_style/model/common";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { assertDefined } from "@ogw_tests/utils";
import { lightRgb } from "@ogw_tests/integration/helpers/data_style/light";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useLightModelTypeColor } from "@ogw_internal/stores/data_style/light/model/common_color";

let id = "";

describe("model", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
    // The light view draws the light viewable the back serves
    useFakeRenderWindow();
    await useHybridViewerStore().addItem(id);
  }, beforeAllTimeout);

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
      await dataStyleStore.setModelComponentsRemoteColor(id, surface_ids, red);
      await sleep(SLEEP_MS);

      await dataStyleStore.setModelComponentTypeRemoteColor(id, "Surface", green);
      await sleep(SLEEP_MS);

      await dataStyleStore.setModelSurfacesRemoteColor(id, [surface_id], blue);
      await sleep(SLEEP_MS);

      expect(dataStyleStore.getModelRemoteColor(id)).toStrictEqual(red);
      expect(dataStyleStore.modelComponentTypeRemoteColor(id, "Surface")).toStrictEqual(green);
      expect(dataStyleStore.modelSurfaceRemoteColor(id, surface_id)).toStrictEqual(blue);

      await nextTick();
      expect(useLightModelTypeColor().modelComponentLightColor(id, surface_id)).toStrictEqual(
        lightRgb(blue),
      );
    });
  });
});
