// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import timers from "node:timers/promises";

// Local imports
import { currentInstance } from "@ogw_internal/database/database";
import { dataStyleTable } from "@ogw_internal/database/tables/data_style";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStyleStore } from "@ogw_front/stores/data_style";

vi.setConfig({ testTimeout: 10_000 });

const CHANGED = "changed-mesh";
const OTHER = "other-mesh";
const MESH_TYPE = "TriangulatedSurface3D";
// Long enough for a live query to run again after a write
const SETTLE_DELAY = 100;

describe("data style cache", () => {
  setupActivePinia();

  beforeEach(async () => {
    const dataStyleStore = useDataStyleStore("viewer_1");
    await dataStyleStore.clear();
    await dataStyleStore.addDataStyle(CHANGED, MESH_TYPE);
    await dataStyleStore.addDataStyle(OTHER, MESH_TYPE);
    await timers.setTimeout(SETTLE_DELAY);
  });

  // Reading every style again on each change cost a read of the whole table per change, and rebuilt
  // Everything computed from the styles
  test("a style change reads no style back from the database", async () => {
    const dataStyleStore = useDataStyleStore("viewer_1");
    // A live query reads from a table of its own transaction: every table shares this prototype
    const readAll = vi.spyOn(currentInstance().Table.prototype, "toArray");

    await dataStyleStore.mutateStyle(CHANGED, { visibility: false });
    await timers.setTimeout(SETTLE_DELAY);
    const readTables = [...readAll.mock.contexts];
    readAll.mockRestore();

    expect(readTables).not.toContainEqual(expect.objectContaining({ name: dataStyleTable.name }));
    expect(dataStyleStore.styles[CHANGED]?.visibility).toBe(false);
    expect(dataStyleStore.styles[OTHER]).toMatchObject({ data_id: OTHER });
  });

  // The switches read a nested style value: it must follow its changes
  test("a nested style change updates what is computed from it", async () => {
    const dataStyleStore = useDataStyleStore("viewer_1");
    const pointsVisibility = computed(() => dataStyleStore.meshPointsRemoteVisibility(CHANGED));

    await dataStyleStore.mutateStyle(CHANGED, { points: { visibility: true } });

    expect(pointsVisibility.value).toBe(true);

    await dataStyleStore.mutateStyle(CHANGED, { points: { visibility: false } });

    expect(pointsVisibility.value).toBe(false);
  });

  test("an added style is cached at once", async () => {
    const dataStyleStore = useDataStyleStore("viewer_1");

    await dataStyleStore.addDataStyle("added-mesh", MESH_TYPE);

    expect(dataStyleStore.styles["added-mesh"]).toMatchObject({ data_id: "added-mesh" });
  });

  test("cleared styles leave the cache at once", async () => {
    const dataStyleStore = useDataStyleStore("viewer_1");

    await dataStyleStore.clear();

    expect(dataStyleStore.styles).toStrictEqual({});
  });

  test("imported styles fill the cache", async () => {
    const dataStyleStore = useDataStyleStore("viewer_1");

    await dataStyleStore.importStores({
      styles: { "imported-mesh": { data_id: "imported-mesh", visibility: true } },
      componentStyles: {},
      modelComponentTypeStyles: {},
    });

    expect(Object.keys(dataStyleStore.styles)).toStrictEqual(["imported-mesh"]);
  });
});
