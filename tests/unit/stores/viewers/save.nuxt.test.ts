// Local imports
import { mockData, mockViewer } from "@ogw_tests/unit/helpers/viewers";
// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { checkProject } from "@ogw_front/utils/project_file/check";
import { projectOwners } from "@ogw_front/composables/project_manager_helpers/owners";
import { registerViewerStores } from "@ogw_tests/unit/helpers/viewer_stores";
import { setupActivePinia } from "@ogw_tests/utils";
import { useAppStore } from "@ogw_front/stores/app";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTreeviewStore } from "@ogw_front/stores/treeview";
import { useViewersStore } from "@ogw_front/stores/viewers";

vi.setConfig({ testTimeout: 10_000 });

const PANEL_WIDTH = 420;
const TWO_VIEWERS = {
  viewers: [
    { id: "viewer_1", name: "Viewer 1", view_id: "" },
    { id: "viewer_2", name: "Viewer 2", view_id: "" },
  ],
  links: [{ id: "link_2", viewerIds: ["viewer_1", "viewer_2"] }],
  counter: 2,
};

describe("viewers saved in a project", () => {
  beforeEach(() => {
    setupActivePinia();
    mockViewer();
    mockData();
  });

  test("the state of every viewer is saved at its version, then read in a new session", async () => {
    const viewersStore = useViewersStore();
    await viewersStore.importStores(TWO_VIEWERS);
    registerViewerStores(["viewer_1", "viewer_2"]);
    useTreeviewStore("viewer_2").panelWidth = PANEL_WIDTH;
    useHybridViewerStore("viewer_2").gridScale = true;

    const project = await useAppStore().exportStores();
    // As the project file holds it
    const text = JSON.stringify(project);
    const saved: unknown = JSON.parse(text);

    expect(saved).toMatchObject({
      stores: {
        viewers: { version: 1, state: { counter: 2, links: TWO_VIEWERS.links } },
        "treeview-viewer_2": { version: 1, state: { panelWidth: PANEL_WIDTH } },
        "hybridViewer-viewer_1": { version: 1, state: { filters: { gridScale: false } } },
        "hybridViewer-viewer_2": { version: 1, state: { filters: { gridScale: true } } },
        "dataStyle-viewer_2": { version: 1 },
        cameraManager: { version: 1 },
      },
    });

    setupActivePinia();
    const checked = checkProject(saved, projectOwners());

    expect(checked.warnings).toStrictEqual([]);
    expect(checked.stores["treeview-viewer_2"]).toMatchObject({ panelWidth: PANEL_WIDTH });
  });
});
