// Third party imports
import { type Mock, beforeEach, describe, expect, test, vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import {
  type Request,
  fakeSceneStore,
  fakeStores,
  mockViewer,
  sentTo,
} from "@ogw_tests/unit/stores/scenes_helpers";
import { MAX_SCENES } from "@ogw_internal/stores/scenes/types";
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

const { viewer } = viewer_schemas.opengeodeweb_viewer;

describe("scenes store", () => {
  let request: Mock<Request> = vi.fn<Request>();

  beforeEach(async () => {
    setupActivePinia();
    fakeStores.clear();
    request = mockViewer();
    await useScenesStore().createScene("empty");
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

  test("closeScene refuses the last scene", async () => {
    const scenesStore = useScenesStore();

    await expect(scenesStore.closeScene("scene_1")).rejects.toThrow("last scene");
    expect(scenesStore.scenes).toHaveLength(1);
  });
});
