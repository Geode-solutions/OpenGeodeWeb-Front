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
// Third party imports
import { type Mock, beforeEach, describe, expect, test, vi } from "vitest";
import { toRaw, watch } from "vue";
import { MAX_VIEWERS } from "@ogw_internal/stores/scenes/types";
import { setupActivePinia } from "@ogw_tests/utils";
import { treeviewConfigDb } from "@ogw_internal/database/accessors";
import { useScenesStore } from "@ogw_front/stores/scenes";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

vi.setConfig({ testTimeout: 10_000 });

vi.mock(import("@ogw_front/stores/data_style") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/stores/scenes_helpers");
  return {
    useDataStyleStore: (viewerId: string): Record<string, unknown> =>
      helpers.fakeSceneStore("dataStyle", viewerId),
  };
});
vi.mock(import("@ogw_front/stores/hybrid_viewer") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/stores/scenes_helpers");
  return {
    useHybridViewerStore: (viewerId: string): Record<string, unknown> =>
      helpers.fakeSceneStore("hybridViewer", viewerId),
  };
});
vi.mock(import("@ogw_front/stores/treeview") as Promise<unknown>, async () => {
  const helpers = await import("@ogw_tests/unit/stores/scenes_helpers");
  return {
    useTreeviewStore: (viewerId: string): Record<string, unknown> =>
      helpers.fakeSceneStore("treeview", viewerId),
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
    await useScenesStore().resetScenes();
  });

  test("createScene duplicate copies content without link", async () => {
    const scenesStore = useScenesStore();
    mockData();
    await scenesStore.addData("viewer_1", DATA_ID);

    await scenesStore.createScene("duplicate", "viewer_1");

    expect(scenesStore.contents.viewer_2).toStrictEqual([DATA_ID]);
    expect(sentTo(request, viewer.add_to_viewer)).toStrictEqual(["viewer_1", "viewer_2"]);
    expect(fakeSceneStore("dataStyle", "viewer_2").applyAllStylesFromState).toHaveBeenCalledWith();
    expect(scenesStore.links).toStrictEqual([]);
  });

  test("a duplicated scene holds the camera of its source before it is shown", async () => {
    const scenesStore = useScenesStore();
    const camera_options = { position: [1, 2, 3] };
    fakeSceneStore("hybridViewer", "viewer_1").exportStores = (): object => ({
      zScale: 2,
      camera_options,
    });
    let shownWith: unknown = undefined;
    watch(
      () => scenesStore.scenes.length,
      () => {
        shownWith = structuredClone(
          toRaw(fakeSceneStore("hybridViewer", "viewer_2").camera_options),
        );
      },
      { flush: "sync" },
    );

    await scenesStore.createScene("duplicate", "viewer_1");

    expect(shownWith).toStrictEqual(camera_options);
    expect(fakeSceneStore("hybridViewer", "viewer_2").zScale).toBe(2);
  });

  test("createScene duplicate_linked links camera and content", async () => {
    const scenesStore = useScenesStore();

    await scenesStore.createScene("duplicate_linked", "viewer_1");

    expect(scenesStore.links).toStrictEqual([
      {
        id: "link_viewer_2",
        viewerIds: ["viewer_1", "viewer_2"],
        channels: ["camera", "content"],
      },
    ]);
  });

  test("createScene refuses beyond MAX_VIEWERS", async () => {
    const scenesStore = useScenesStore();
    await scenesStore.createScene("duplicate", "viewer_1");
    await scenesStore.createScene("duplicate", "viewer_1");
    await scenesStore.createScene("duplicate", "viewer_1");

    expect(scenesStore.scenes).toHaveLength(MAX_VIEWERS);

    await expect(scenesStore.createScene("duplicate", "viewer_1")).rejects.toThrow("at most");
    expect(scenesStore.scenes).toHaveLength(MAX_VIEWERS);
  });

  test("addData propagates only through content links", async () => {
    const scenesStore = useScenesStore();
    mockData();
    await scenesStore.createScene("duplicate_linked", "viewer_1");
    await scenesStore.createScene("duplicate", "viewer_1");

    await scenesStore.addData("viewer_1", DATA_ID);

    expect(scenesStore.contents).toStrictEqual({
      viewer_1: [DATA_ID],
      viewer_2: [DATA_ID],
      viewer_3: [],
    });
    expect(sentTo(request, viewer.add_to_viewer)).toStrictEqual(["viewer_1", "viewer_2"]);
  });

  test("closeScene keeps the remaining link", async () => {
    const scenesStore = useScenesStore();
    await scenesStore.createScene("duplicate_linked", "viewer_1");
    await scenesStore.createScene("duplicate_linked", "viewer_2");

    await scenesStore.closeScene("viewer_3");

    expect(scenesStore.scenes.map((scene) => scene.id)).toStrictEqual(["viewer_1", "viewer_2"]);
    expect(scenesStore.links).toStrictEqual([
      {
        id: "link_viewer_2",
        viewerIds: ["viewer_1", "viewer_2"],
        channels: ["camera", "content"],
      },
    ]);
    expect(sentTo(request, viewer.delete_viewer)).toStrictEqual(["viewer_3"]);
    expect(fakeSceneStore("treeview", "viewer_3").$dispose).toHaveBeenCalledWith();
  });

  test("closeScene deletes the rows of the scene only", async () => {
    const scenesStore = useScenesStore();
    await scenesStore.createScene("duplicate", "viewer_1");
    await treeviewConfigDb().put({ ...TREEVIEW_CONFIG, viewer_id: "viewer_1" });
    await treeviewConfigDb().put({ ...TREEVIEW_CONFIG, viewer_id: "viewer_2" });

    await scenesStore.closeScene("viewer_2");

    expect(fakeSceneStore("dataStyle", "viewer_2").clear).toHaveBeenCalledWith();
    await expect(treeviewConfigDb().get("viewer_2")).resolves.toBeUndefined();
    await expect(treeviewConfigDb().get("viewer_1")).resolves.toBeDefined();
  });

  test("closeScene drops a link of one", async () => {
    const scenesStore = useScenesStore();
    const { deleteItem } = mockData();
    await scenesStore.addData("viewer_1", DATA_ID);
    await scenesStore.createScene("duplicate_linked", "viewer_1");

    await scenesStore.closeScene("viewer_2");

    expect(scenesStore.links).toStrictEqual([]);
    expect(scenesStore.contents).toStrictEqual({ viewer_1: [DATA_ID] });
    expect(deleteItem).not.toHaveBeenCalled();
  });

  test("unknown scene ids are rejected", async () => {
    const scenesStore = useScenesStore();
    await scenesStore.createScene("duplicate", "viewer_1");
    fakeStores.clear();

    await expect(scenesStore.createScene("duplicate", "viewer_9")).rejects.toThrow("Unknown scene");
    await expect(scenesStore.closeScene("viewer_9")).rejects.toThrow("Unknown scene");
    expect(scenesStore.scenes).toHaveLength(2);
    expect(fakeStores.size).toBe(0);
  });

  test("a new scene takes the lowest free name", async () => {
    const scenesStore = useScenesStore();
    await scenesStore.createScene("duplicate", "viewer_1");
    await scenesStore.closeScene("viewer_2");

    const viewerId = await scenesStore.createScene("duplicate", "viewer_1");

    expect(viewerId).toBe("viewer_3");
    expect(scenesStore.scenes.map((scene) => scene.name)).toStrictEqual(["Scene 1", "Scene 2"]);
  });

  test("closeScene refuses the last scene", async () => {
    const scenesStore = useScenesStore();

    await expect(scenesStore.closeScene("viewer_1")).rejects.toThrow("last scene");
    expect(scenesStore.scenes).toHaveLength(1);
  });
});
