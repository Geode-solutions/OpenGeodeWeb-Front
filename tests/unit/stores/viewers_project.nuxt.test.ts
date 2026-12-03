// Local imports
import {
  DATA_ID,
  DATA_ITEM,
  fakeStores,
  fakeViewerStore,
  mockData,
  mockViewer,
} from "@ogw_tests/unit/stores/viewers_helpers";
// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { restoreProject } from "@ogw_front/composables/project_manager_helpers/restore";
import { setupActivePinia } from "@ogw_tests/utils";
import { useViewersStore } from "@ogw_front/stores/viewers";

vi.setConfig({ testTimeout: 10_000 });

vi.mock(import("@ogw_front/stores/data_style") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/stores/viewers_helpers");
  return {
    useDataStyleStore: (viewerId: string): Record<string, unknown> =>
      helpers.fakeViewerStore("dataStyle", viewerId),
  };
});
vi.mock(import("@ogw_front/stores/hybrid_viewer") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/stores/viewers_helpers");
  return {
    useHybridViewerStore: (viewerId: string): Record<string, unknown> =>
      helpers.fakeViewerStore("hybridViewer", viewerId),
  };
});
vi.mock(import("@ogw_front/stores/treeview") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/stores/viewers_helpers");
  return {
    useTreeviewStore: (viewerId: string): Record<string, unknown> =>
      helpers.fakeViewerStore("treeview", viewerId),
  };
});
vi.mock(import("@ogw_front/stores/basemap") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/stores/viewers_helpers");
  return {
    useBasemapStore: (): Record<string, unknown> => helpers.fakeViewerStore("basemap", "project"),
  };
});

const PANEL_WIDTH = 320;
const Z_SCALE = 2;
const DATA_STYLE = {
  styles: { [DATA_ID]: { data_id: DATA_ID, visibility: true } },
  componentStyles: {},
};

describe("viewers of a project", () => {
  beforeEach(() => {
    setupActivePinia();
    fakeStores.clear();
  });

  test("export then import keeps two viewers and their link", async () => {
    mockViewer();
    mockData();
    const viewersStore = useViewersStore();
    await viewersStore.resetViewers();
    await viewersStore.addData(DATA_ID);
    await viewersStore.createViewer("duplicate_linked", "viewer_1");
    const exported = viewersStore.exportStores();
    const { links } = exported;

    // The project is opened in a new session
    setupActivePinia();
    fakeStores.clear();
    mockViewer();
    mockData();
    await restoreProject({
      viewers: exported,
      data: { items: [DATA_ITEM], modelComponents: [], modelComponentsRelations: [] },
      "dataStyle-viewer_2": DATA_STYLE,
    });

    const restored = useViewersStore();

    expect(restored.viewers.map((viewer) => viewer.id)).toStrictEqual(["viewer_1", "viewer_2"]);
    expect(restored.links).toStrictEqual(links);
    expect(restored.contents).toStrictEqual({ viewer_1: [DATA_ID], viewer_2: [DATA_ID] });
    expect(fakeViewerStore("dataStyle", "viewer_2").importStores).toHaveBeenCalledWith(DATA_STYLE);
  });

  test("a viewer opened again under the same id starts from an empty state", async () => {
    const pinia = setupActivePinia();
    mockViewer();
    mockData();
    const viewersStore = useViewersStore();
    await viewersStore.resetViewers();
    // The state of the viewer_1 shown before: its stores of the same id would be hydrated from it
    pinia.state.value["hybridViewer-viewer_1"] = { status: "CREATED" };

    await viewersStore.resetViewers();

    expect(pinia.state.value).not.toHaveProperty("hybridViewer-viewer_1");
  });

  test("importStores maps a legacy snapshot to viewer_1", async () => {
    mockViewer();
    mockData();
    const treeview = { panelWidth: PANEL_WIDTH };
    const hybridViewer = { zScale: Z_SCALE };

    await restoreProject({
      data: { items: [DATA_ITEM], modelComponents: [], modelComponentsRelations: [] },
      treeview,
      hybridViewer,
      dataStyle: DATA_STYLE,
    });

    const viewersStore = useViewersStore();

    expect(viewersStore.viewers.map((viewer) => viewer.id)).toStrictEqual(["viewer_1"]);
    expect(viewersStore.contents).toStrictEqual({ viewer_1: [DATA_ID] });
    expect(fakeViewerStore("dataStyle", "viewer_1").importStores).toHaveBeenCalledWith(DATA_STYLE);
    expect(fakeViewerStore("treeview", "viewer_1").importStores).toHaveBeenCalledWith(treeview);
    expect(fakeViewerStore("hybridViewer", "viewer_1").importStores).toHaveBeenCalledWith(
      hybridViewer,
    );
  });
});
