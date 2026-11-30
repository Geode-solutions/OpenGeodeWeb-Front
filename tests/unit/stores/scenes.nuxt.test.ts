// Third party imports
import { type Mock, beforeEach, describe, expect, test, vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import {
  DATA_ID,
  type Request,
  fakeSceneStore,
  fakeStores,
  mockData,
  mockViewer,
  sentTo,
} from "@ogw_tests/unit/stores/scenes_helpers";
import { MAX_SCENES } from "@ogw_internal/stores/scenes/types";
import { setupActivePinia } from "@ogw_tests/utils";
import { treeviewConfigDb } from "@ogw_internal/database/database";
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

const { viewer } = viewer_schemas.opengeodeweb_viewer;
const TREEVIEW_CONFIG = {
  opened_views: [],
  panelWidth: 0,
  additionalPanelWidth: 0,
  selectionIds: [],
  rowHeights: [],
};

describe("scenes store", () => {
  let request: Mock<Request> = vi.fn<Request>();

  beforeEach(async () => {
    setupActivePinia();
    fakeStores.clear();
    request = mockViewer();
    await useScenesStore().createScene("empty");
  });

  test("createScene empty has no content", async () => {
    const scenesStore = useScenesStore();
    mockData();
    await scenesStore.addData("scene_1", DATA_ID);

    const sceneId = await scenesStore.createScene("empty");

    expect(sceneId).toBe("scene_2");
    expect(scenesStore.contents.scene_2).toStrictEqual([]);
    expect(scenesStore.scenes.map((scene) => scene.view_id)).toStrictEqual([
      "view_scene_1",
      "view_scene_2",
    ]);
    expect(scenesStore.links).toStrictEqual([]);
  });

  test("createScene duplicate copies content without link", async () => {
    const scenesStore = useScenesStore();
    mockData();
    await scenesStore.addData("scene_1", DATA_ID);

    await scenesStore.createScene("duplicate", "scene_1");

    expect(scenesStore.contents.scene_2).toStrictEqual([DATA_ID]);
    expect(sentTo(request, viewer.add_to_scene)).toStrictEqual(["scene_1", "scene_2"]);
    expect(fakeSceneStore("dataStyle", "scene_2").applyAllStylesFromState).toHaveBeenCalledWith();
    expect(scenesStore.links).toStrictEqual([]);
  });

  test("createScene duplicate_linked links camera and content", async () => {
    const scenesStore = useScenesStore();

    await scenesStore.createScene("duplicate_linked", "scene_1");

    expect(scenesStore.links).toStrictEqual([
      {
        id: "link_scene_2",
        sceneIds: ["scene_1", "scene_2"],
        channels: ["camera", "content"],
      },
    ]);
  });

  test("createScene refuses beyond MAX_SCENES", async () => {
    const scenesStore = useScenesStore();
    await scenesStore.createScene("empty");
    await scenesStore.createScene("empty");
    await scenesStore.createScene("empty");
    expect(scenesStore.scenes).toHaveLength(MAX_SCENES);

    await expect(scenesStore.createScene("empty")).rejects.toThrow("at most");
    expect(scenesStore.scenes).toHaveLength(MAX_SCENES);
  });

  test("addData propagates only through content links", async () => {
    const scenesStore = useScenesStore();
    mockData();
    await scenesStore.createScene("duplicate_linked", "scene_1");
    await scenesStore.createScene("duplicate", "scene_1");

    await scenesStore.addData("scene_1", DATA_ID);

    expect(scenesStore.contents).toStrictEqual({
      scene_1: [DATA_ID],
      scene_2: [DATA_ID],
      scene_3: [],
    });
    expect(sentTo(request, viewer.add_to_scene)).toStrictEqual(["scene_1", "scene_2"]);
  });

  test("removeData keeps data shown elsewhere", async () => {
    const scenesStore = useScenesStore();
    const { deleteItem } = mockData();
    await scenesStore.addData("scene_1", DATA_ID);
    await scenesStore.createScene("duplicate", "scene_1");

    await scenesStore.removeData("scene_1", DATA_ID);

    expect(scenesStore.contents).toStrictEqual({
      scene_1: [],
      scene_2: [DATA_ID],
    });
    expect(sentTo(request, viewer.remove_from_scene)).toStrictEqual(["scene_1"]);
    expect(deleteItem).not.toHaveBeenCalled();

    await scenesStore.removeData("scene_2", DATA_ID);

    expect(deleteItem).toHaveBeenCalledWith(DATA_ID);
  });

  test("removeData ignores data the scene does not show", async () => {
    const scenesStore = useScenesStore();
    const { deleteItem } = mockData();

    await scenesStore.removeData("scene_1", DATA_ID);

    expect(scenesStore.contents).toStrictEqual({ scene_1: [] });
    expect(deleteItem).not.toHaveBeenCalled();
  });

  test("removeData deletes data when last", async () => {
    const scenesStore = useScenesStore();
    const { deleteItem } = mockData();
    await scenesStore.addData("scene_1", DATA_ID);
    await scenesStore.createScene("duplicate_linked", "scene_1");

    await scenesStore.removeData("scene_2", DATA_ID);

    expect(scenesStore.contents).toStrictEqual({ scene_1: [], scene_2: [] });
    expect(deleteItem).toHaveBeenCalledWith(DATA_ID);
  });

  test("closeScene keeps the remaining link", async () => {
    const scenesStore = useScenesStore();
    await scenesStore.createScene("duplicate_linked", "scene_1");
    await scenesStore.createScene("duplicate_linked", "scene_2");

    await scenesStore.closeScene("scene_3");

    expect(scenesStore.scenes.map((scene) => scene.id)).toStrictEqual(["scene_1", "scene_2"]);
    expect(scenesStore.links).toStrictEqual([
      {
        id: "link_scene_2",
        sceneIds: ["scene_1", "scene_2"],
        channels: ["camera", "content"],
      },
    ]);
    expect(sentTo(request, viewer.delete_scene)).toStrictEqual(["scene_3"]);
    expect(fakeSceneStore("treeview", "scene_3").$dispose).toHaveBeenCalledWith();
  });

  test("closeScene deletes the rows of the scene only", async () => {
    const scenesStore = useScenesStore();
    await scenesStore.createScene("empty");
    await treeviewConfigDb().put({ ...TREEVIEW_CONFIG, scene_id: "scene_1" });
    await treeviewConfigDb().put({ ...TREEVIEW_CONFIG, scene_id: "scene_2" });

    await scenesStore.closeScene("scene_2");

    expect(fakeSceneStore("dataStyle", "scene_2").clear).toHaveBeenCalledWith();
    await expect(treeviewConfigDb().get("scene_2")).resolves.toBeUndefined();
    await expect(treeviewConfigDb().get("scene_1")).resolves.toBeDefined();
  });

  test("closeScene drops a link of one", async () => {
    const scenesStore = useScenesStore();
    const { deleteItem } = mockData();
    await scenesStore.addData("scene_1", DATA_ID);
    await scenesStore.createScene("duplicate_linked", "scene_1");

    await scenesStore.closeScene("scene_2");

    expect(scenesStore.links).toStrictEqual([]);
    expect(scenesStore.contents).toStrictEqual({ scene_1: [DATA_ID] });
    expect(deleteItem).not.toHaveBeenCalled();
  });

  test("createScene refuses a duplicate without source", async () => {
    const scenesStore = useScenesStore();

    await expect(scenesStore.createScene("duplicate")).rejects.toThrow("source scene");
    expect(scenesStore.scenes).toHaveLength(1);
  });

  test("unknown scene ids are rejected", async () => {
    const scenesStore = useScenesStore();
    await scenesStore.createScene("empty");

    await expect(scenesStore.createScene("duplicate", "scene_9")).rejects.toThrow("Unknown scene");
    await expect(scenesStore.closeScene("scene_9")).rejects.toThrow("Unknown scene");
    expect(scenesStore.scenes).toHaveLength(2);
    expect(fakeStores.size).toBe(0);
  });

  test("closeScene refuses the last scene", async () => {
    const scenesStore = useScenesStore();

    await expect(scenesStore.closeScene("scene_1")).rejects.toThrow("last scene");
    expect(scenesStore.scenes).toHaveLength(1);
  });
});
