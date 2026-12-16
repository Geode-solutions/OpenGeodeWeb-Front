// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { UTM } from "@ogw_tests/unit/helpers/project_file";
import { checkProject } from "@ogw_front/utils/project_file/check";
import { projectOwners } from "@ogw_front/composables/project_manager_helpers/owners";
import { setupActivePinia } from "@ogw_tests/utils";
import snapshotV0 from "@ogw_tests/data/projects/snapshot_v0.json";
import snapshotV0LegacyId from "@ogw_tests/data/projects/snapshot_v0_legacy_id.json";
import snapshotV0NoCrs from "@ogw_tests/data/projects/snapshot_v0_no_crs.json";

vi.setConfig({ testTimeout: 10_000 });

describe("legacy project", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  test("a project saved with data_id keeps every store as it is", () => {
    const checked = checkProject(snapshotV0, projectOwners());

    expect(checked.stores).toStrictEqual(snapshotV0);
    expect(checked.warnings).toStrictEqual([]);
  });

  // The legacy fixture is the data_id one with `id` on the data, component, relation and style rows
  test("a project saved with the legacy id gets a data_id on every row", () => {
    const checked = checkProject(snapshotV0LegacyId, projectOwners());

    expect(checked.stores.data).toStrictEqual(snapshotV0.data);
    expect(checked.stores.dataStyle).toStrictEqual(snapshotV0.dataStyle);
    expect(checked.stores).toStrictEqual(snapshotV0);
  });

  // Its oldest data, the model, is the second item: in UTM
  test("a project saved without a project crs takes the crs of its oldest data", () => {
    const checked = checkProject(snapshotV0NoCrs, projectOwners());

    expect(checked.stores.crs).toStrictEqual({ projectCrs: UTM });
    expect(checked.stores.data).toStrictEqual(snapshotV0.data);
  });

  test("a legacy treeview selection becomes its selection ids", () => {
    const raw = { treeview: { panelWidth: 300, selection: ["mesh-1", { id: "model-1" }] } };
    const checked = checkProject(raw, projectOwners());

    expect(checked.stores.treeview).toStrictEqual({
      panelWidth: 300,
      selectionIds: ["mesh-1", "model-1"],
    });
  });

  test("legacy styles without styles by component type get none", () => {
    const raw = { dataStyle: { styles: {}, componentStyles: {} } };
    const checked = checkProject(raw, projectOwners());

    expect(checked.stores.dataStyle).toStrictEqual({
      styles: {},
      componentStyles: {},
      modelComponentTypeStyles: {},
    });
  });
});
