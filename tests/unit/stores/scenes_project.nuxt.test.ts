// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  DATA_ID,
  DATA_ITEM,
  fakeSceneStore,
  fakeStores,
  mockData,
  mockViewer,
} from "@ogw_tests/unit/stores/scenes_helpers";
import { restoreProject } from "@ogw_front/composables/project_manager_helpers/restore";
import { setupActivePinia } from "@ogw_tests/utils";
import { useScenesStore } from "@ogw_front/stores/scenes";

vi.setConfig({ testTimeout: 10_000 });

vi.mock(import("@ogw_front/stores/data_style") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/stores/scenes_helpers");
  return {
    useDataStyleStore: (sceneId: string): Record<string, unknown> =>
      helpers.fakeSceneStore("dataStyle", sceneId),
  };
});
vi.mock(import("@ogw_front/stores/hybrid_viewer") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/stores/scenes_helpers");
  return {
    useHybridViewerStore: (sceneId: string): Record<string, unknown> =>
      helpers.fakeSceneStore("hybridViewer", sceneId),
  };
});
vi.mock(import("@ogw_front/stores/treeview") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/stores/scenes_helpers");
  return {
    useTreeviewStore: (sceneId: string): Record<string, unknown> =>
      helpers.fakeSceneStore("treeview", sceneId),
  };
});
vi.mock(import("@ogw_front/stores/basemap") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/stores/scenes_helpers");
  return {
    useBasemapStore: (): Record<string, unknown> => helpers.fakeSceneStore("basemap", "project"),
  };
});

const PANEL_WIDTH = 320;
const Z_SCALE = 2;
const DATA_STYLE = {
  styles: { [DATA_ID]: { data_id: DATA_ID, visibility: true } },
  componentStyles: {},
};

describe("scenes of a project", () => {
  beforeEach(() => {
    setupActivePinia();
    fakeStores.clear();
  });

  test("export then import keeps two scenes and their link", async () => {
    mockViewer();
    mockData();
    const scenesStore = useScenesStore();
    await scenesStore.createScene("empty");
    await scenesStore.addData("scene_1", DATA_ID);
    await scenesStore.createScene("duplicate_linked", "scene_1");
    const exported = scenesStore.exportStores();
    const { links } = exported;

    // The project is opened in a new session
    setupActivePinia();
    fakeStores.clear();
    mockViewer();
    mockData();
    await restoreProject({
      scenes: exported,
      data: { items: [DATA_ITEM], modelComponents: [], modelComponentsRelations: [] },
      "dataStyle-scene_2": DATA_STYLE,
    });

    const restored = useScenesStore();

    expect(restored.scenes.map((scene) => scene.id)).toStrictEqual(["scene_1", "scene_2"]);
    expect(restored.links).toStrictEqual(links);
    expect(restored.contents).toStrictEqual({ scene_1: [DATA_ID], scene_2: [DATA_ID] });
    expect(fakeSceneStore("dataStyle", "scene_2").importStores).toHaveBeenCalledWith(DATA_STYLE);
  });

  test("importStores maps a legacy snapshot to scene_1", async () => {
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

    const scenesStore = useScenesStore();

    expect(scenesStore.scenes.map((scene) => scene.id)).toStrictEqual(["scene_1"]);
    expect(scenesStore.contents).toStrictEqual({ scene_1: [DATA_ID] });
    expect(fakeSceneStore("dataStyle", "scene_1").importStores).toHaveBeenCalledWith(DATA_STYLE);
    expect(fakeSceneStore("treeview", "scene_1").importStores).toHaveBeenCalledWith(treeview);
    expect(fakeSceneStore("hybridViewer", "scene_1").importStores).toHaveBeenCalledWith(
      hybridViewer,
    );
  });
});
