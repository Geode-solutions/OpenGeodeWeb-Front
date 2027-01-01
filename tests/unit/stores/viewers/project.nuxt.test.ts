// Local imports
import {
  DATA_ID,
  DATA_ITEM,
  fakeStores,
  fakeViewerStore,
  mockData,
  mockViewer,
} from "@ogw_tests/unit/helpers/viewers";
// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import { resetProject } from "@ogw_front/composables/project_manager_helpers/reset";
import { restoreProject } from "@ogw_front/composables/project_manager_helpers/restore";
import { useViewerStore } from "@ogw_front/stores/viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";

vi.setConfig({ testTimeout: 10_000 });

vi.mock(import("@ogw_front/stores/data_style") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/helpers/viewers");
  return helpers.fakeViewerStoreModule("DataStyle", "dataStyle");
});
vi.mock(import("@ogw_front/stores/hybrid_viewer") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/helpers/viewers");
  return helpers.fakeViewerStoreModule("HybridViewer", "hybridViewer");
});
vi.mock(import("@ogw_front/stores/treeview") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/helpers/viewers");
  return helpers.fakeViewerStoreModule("Treeview", "treeview");
});
vi.mock(import("@ogw_front/stores/basemap") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/helpers/viewers");
  return {
    useBasemapStore: (): Record<string, unknown> => helpers.fakeViewerStore("basemap", "project"),
  };
});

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
      stores: {
        viewers: exported,
        data: { items: [DATA_ITEM], modelComponents: [], modelComponentsRelations: [] },
        "dataStyle-viewer_2": DATA_STYLE,
      },
      extensions: {},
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

  test("resetting the project leaves viewer_1 alone, and empty", async () => {
    mockViewer();
    mockData();
    const viewersStore = useViewersStore();
    await viewersStore.resetViewers();
    await viewersStore.addData(DATA_ID);
    await viewersStore.createViewer("duplicate_linked", "viewer_1");
    useViewerStore().ws_connect = vi.fn<() => Promise<void>>();
    fakeViewerStore("basemap", "project").reset = vi.fn<() => void>();

    await resetProject();

    expect(viewersStore.viewers.map((viewer) => viewer.id)).toStrictEqual(["viewer_1"]);
    expect(viewersStore.contents).toStrictEqual({ viewer_1: [] });
    expect(viewersStore.links).toStrictEqual([]);
    expect(fakeViewerStore("treeview", "viewer_2").$dispose).toHaveBeenCalledWith();
  });

  // The mouse over a viewer still asks it what is under it: the data released, it would answer an error
  test("resetting the project closes the viewers before their data are released", async () => {
    mockViewer();
    mockData();
    const viewersStore = useViewersStore();
    await viewersStore.resetViewers();
    const viewerStore = useViewerStore();
    viewerStore.ws_connect = vi.fn<() => Promise<void>>();
    fakeViewerStore("basemap", "project").reset = vi.fn<() => void>();
    const openAtRelease: string[][] = [];
    async function call(): Promise<void> {
      await Promise.resolve();
      openAtRelease.push(viewersStore.viewers.map((viewer) => viewer.id));
    }
    viewerStore.client = mockAs<typeof viewerStore.client>({
      getConnection: (): object => ({ getSession: (): object => ({ call }) }),
    });

    await resetProject();

    expect(openAtRelease).toStrictEqual([[]]);
    expect(viewersStore.viewers.map((viewer) => viewer.id)).toStrictEqual(["viewer_1"]);
  });

  test("a project without its viewers opens in viewer_1", async () => {
    mockViewer();
    mockData();

    await restoreProject({
      stores: {
        data: { items: [DATA_ITEM], modelComponents: [], modelComponentsRelations: [] },
        "dataStyle-viewer_1": DATA_STYLE,
      },
      extensions: {},
    });

    const viewersStore = useViewersStore();

    expect(viewersStore.viewers.map((viewer) => viewer.id)).toStrictEqual(["viewer_1"]);
    expect(viewersStore.contents).toStrictEqual({ viewer_1: [DATA_ID] });
    expect(fakeViewerStore("dataStyle", "viewer_1").importStores).toHaveBeenCalledWith(DATA_STYLE);
  });
});
