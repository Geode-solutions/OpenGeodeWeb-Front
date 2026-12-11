// Third party imports
import { beforeEach, describe, expect, test } from "vitest";

// Local imports
import { MODEL_ID, model, modelDetail } from "@ogw_tests/unit/helpers/hybrid_detail";
import {
  getComponentLightViewables,
  setComponentLightViewables,
} from "@ogw_internal/stores/data/model/light_viewables";
import { recordDatabaseWrites } from "@ogw_tests/unit/helpers/database_writes";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStore } from "@ogw_front/stores/data";

const storedLightViewables = Object.fromEntries(
  modelDetail.mesh_components.map(({ geode_id, binary_light_viewable }) => [
    geode_id,
    binary_light_viewable,
  ]),
);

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
    const recorder = recordDatabaseWrites();

    await setComponentLightViewables(MODEL_ID, modelDetail.mesh_components);
    recorder.stop();

    expect(recorder.writes()).toBe(1);
    await expect(getComponentLightViewables(MODEL_ID)).resolves.toStrictEqual(storedLightViewables);
  });

  // The components are read on every visibility change and by the object tree: they must not wait for
  // The light viewables to be written, nor carry them
  test("storing the light viewables leaves the model components untouched", async () => {
    const recorder = recordDatabaseWrites();

    await setComponentLightViewables(MODEL_ID, modelDetail.mesh_components);
    recorder.stop();

    expect(recorder.tables()).toStrictEqual(["model_component_light_viewables"]);
  });

  test("a deleted model takes its light viewables with it", async () => {
    await setComponentLightViewables(MODEL_ID, modelDetail.mesh_components);

    await useDataStore().deleteItem(MODEL_ID);

    await expect(getComponentLightViewables(MODEL_ID)).resolves.toStrictEqual({});
  });
});
