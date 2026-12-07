// Third party imports
import { beforeEach, describe, expect, test } from "vitest";

// Local imports
import { MODEL_ID, model, modelDetail } from "@ogw_tests/unit/helpers/hybrid_detail";
import {
  getComponentLightViewables,
  setComponentLightViewables,
} from "@ogw_internal/stores/data/model/light_viewables";
import { countDatabaseWrites } from "@ogw_tests/unit/helpers/database_writes";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStore } from "@ogw_front/stores/data";

describe("component light viewables", () => {
  setupActivePinia();

  beforeEach(async () => {
    const dataStore = useDataStore();
    await dataStore.clear();
    await dataStore.addItem(model);
    await dataStore.addComponents(model);
  });

  // One write per component queues the reads of the components (e.g. a visibility change) behind every
  // Write and re-runs their live queries once per component
  test("the light viewables of a model are stored in one write", async () => {
    const counter = countDatabaseWrites();

    await setComponentLightViewables(MODEL_ID, modelDetail.mesh_components);
    counter.stop();

    expect(counter.writes()).toBe(1);
    await expect(getComponentLightViewables(MODEL_ID)).resolves.toStrictEqual(
      Object.fromEntries(
        modelDetail.mesh_components.map(({ geode_id, binary_light_viewable }) => [
          geode_id,
          binary_light_viewable,
        ]),
      ),
    );
  });
});
