// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { UTM } from "@ogw_tests/unit/helpers/project_file";
import { checkProject } from "@ogw_front/utils/project_file/check";
import { getActivePinia } from "pinia";
import { projectOwners } from "@ogw_front/composables/project_manager_helpers/owners";
import { setupActivePinia } from "@ogw_tests/utils";
import snapshotV0 from "@ogw_tests/data/projects/snapshot_v0.json";
import snapshotV0LegacyId from "@ogw_tests/data/projects/snapshot_v0_legacy_id.json";
import snapshotV0NoCrs from "@ogw_tests/data/projects/snapshot_v0_no_crs.json";
import snapshotV0Viewers from "@ogw_tests/data/projects/snapshot_v0_viewers.json";
import { useViewersStore } from "@ogw_front/stores/viewers";

vi.setConfig({ testTimeout: 10_000 });

// The single viewer fixture once upgraded: its viewer is viewer_1, and its components have a block_id. The fixture
// With several viewers holds the same data
const SINGLE_VIEWER_PROJECT = {
  viewers: {
    viewers: [{ id: "viewer_1", name: "Viewer 1", view_id: "" }],
    links: [],
    counter: 1,
  },
  data: snapshotV0Viewers.data,
  "treeview-viewer_1": snapshotV0.treeview,
  "hybridViewer-viewer_1": snapshotV0.hybridViewer,
  "dataStyle-viewer_1": snapshotV0.dataStyle,
  crs: snapshotV0.crs,
  basemap: snapshotV0.basemap,
};

describe("legacy project", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  test("a project saved with several viewers keeps every store as it is", () => {
    const checked = checkProject(snapshotV0Viewers, projectOwners());

    expect(checked.stores).toStrictEqual(snapshotV0Viewers);
    expect(checked.warnings).toStrictEqual([]);
  });

  test("reading a project opens none of its viewers", () => {
    checkProject(snapshotV0Viewers, projectOwners());

    expect(useViewersStore().viewers).toStrictEqual([]);
    expect(getActivePinia()?.state.value).not.toHaveProperty("treeview-viewer_3");
  });

  test("not valid viewers are refused", () => {
    const raw = { ...snapshotV0Viewers, viewers: { viewers: "viewer_1" } };

    expect(() => checkProject(raw, projectOwners())).toThrow(
      "The saved viewers of this project are not valid.",
    );
  });

  test("a project saved with a single viewer opens it as viewer_1", () => {
    const checked = checkProject(snapshotV0, projectOwners());

    expect(checked.stores).toStrictEqual(SINGLE_VIEWER_PROJECT);
    expect(checked.warnings).toStrictEqual([]);
  });

  // The legacy fixture is the data_id one with `id` on the data, component, relation and style rows
  test("a project saved with the legacy id gets a data_id on every row", () => {
    const checked = checkProject(snapshotV0LegacyId, projectOwners());

    expect(checked.stores).toStrictEqual(SINGLE_VIEWER_PROJECT);
  });

  // Its oldest data, the model, is the second item: in UTM
  test("a project saved without a project crs takes the crs of its oldest data", () => {
    const checked = checkProject(snapshotV0NoCrs, projectOwners());

    expect(checked.stores.crs).toStrictEqual({ projectCrs: UTM });
    expect(checked.stores.data).toStrictEqual(SINGLE_VIEWER_PROJECT.data);
  });

  test("a legacy treeview selection becomes its selection ids", () => {
    const raw = { treeview: { panelWidth: 300, selection: ["mesh-1", { id: "model-1" }] } };
    const checked = checkProject(raw, projectOwners());

    expect(checked.stores["treeview-viewer_1"]).toStrictEqual({
      panelWidth: 300,
      selectionIds: ["mesh-1", "model-1"],
    });
  });

  test("legacy styles without styles by component type get none", () => {
    const raw = { dataStyle: { styles: {}, componentStyles: {} } };
    const checked = checkProject(raw, projectOwners());

    expect(checked.stores["dataStyle-viewer_1"]).toStrictEqual({
      styles: {},
      componentStyles: {},
      modelComponentTypeStyles: {},
    });
  });
});
