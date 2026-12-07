// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { MESH_ID, mesh } from "@ogw_tests/unit/helpers/hybrid_detail";
import { getLightViewable, setLightViewable } from "@ogw_internal/stores/data/light_viewable";
import { dataDb } from "@ogw_internal/database/accessors.js";
import { recordDatabaseWrites } from "@ogw_tests/unit/helpers/database_writes";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStore } from "@ogw_front/stores/data";

vi.setConfig({ testTimeout: 10_000 });

describe("item light viewable", () => {
  setupActivePinia();

  beforeEach(async () => {
    await useDataStore().clear();
  });

  // Every reader of the data table (the object tree, the visibility) would copy the binary on each change
  test("an added item keeps its light viewable apart from its row", async () => {
    await useDataStore().addItem(mesh);

    const row = await dataDb().get(MESH_ID);

    expect(row).not.toHaveProperty("binary_light_viewable");
    await expect(getLightViewable(MESH_ID)).resolves.toBe(mesh.binary_light_viewable);
  });

  test("storing a refined light viewable leaves the data table untouched", async () => {
    await useDataStore().addItem(mesh);
    const recorder = recordDatabaseWrites();

    await setLightViewable(MESH_ID, "refined light");
    recorder.stop();

    expect(recorder.tables()).toStrictEqual(["data_light_viewables"]);
    await expect(getLightViewable(MESH_ID)).resolves.toBe("refined light");
  });

  test("a deleted item takes its light viewable with it", async () => {
    await useDataStore().addItem(mesh);

    await useDataStore().deleteItem(MESH_ID);

    await expect(getLightViewable(MESH_ID)).resolves.toBeUndefined();
  });

  test("an item imported with no viewable file is not viewable and stores no light viewable", async () => {
    await useDataStore().addItem({ ...mesh, binary_light_viewable: "not_viewable" });

    await expect(useDataStore().fetchIsViewable(MESH_ID)).resolves.toBe(false);
    await expect(getLightViewable(MESH_ID)).resolves.toBeUndefined();
  });

  // The project file format is unchanged: a saved item holds its light viewable
  test("the exported items carry their light viewable", async () => {
    await useDataStore().addItem(mesh);

    const { items } = await useDataStore().exportStores();

    expect(items).toStrictEqual([
      expect.objectContaining({
        data_id: MESH_ID,
        binary_light_viewable: mesh.binary_light_viewable,
      }),
    ]);
  });
});
