// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import {
  type Request,
  fakeStores,
  mockViewer,
  sentTo,
} from "@ogw_tests/unit/stores/scenes_helpers";
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import { setSceneColors } from "@ogw_front/utils/default_styles";
import { useScenesStore } from "@ogw_front/stores/scenes";
import { useViewerStore } from "@ogw_front/stores/viewer";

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
const BRAND_BACKGROUND = { red: 160, green: 180, blue: 187, alpha: 1 };

// A viewer that outlives the front: it keeps its scenes and refuses to create one twice
function mockLastingViewer(viewerScenes: Set<string>): void {
  const viewerStore = useViewerStore();
  viewerStore.request = mockAs<typeof viewerStore.request>(
    vi.fn<Request>(async ({ schema, params }) => {
      await Promise.resolve();
      const sceneId = String(params.scene_id);
      if (schema.$id === viewer.reset_scenes.$id) {
        viewerScenes.clear();
      } else if (schema.$id === viewer.create_scene.$id) {
        if (viewerScenes.has(sceneId)) {
          throw new Error(`Scene ${sceneId} already exists`);
        }
        viewerScenes.add(sceneId);
      }
      return { view_id: `view_${sceneId}` };
    }),
  );
}

describe("scenes in the viewer", () => {
  beforeEach(() => {
    setupActivePinia();
    fakeStores.clear();
  });

  afterEach(() => {
    setSceneColors({});
  });

  test("a new scene gets the app colors", async () => {
    const request = mockViewer();
    setSceneColors({ background: BRAND_BACKGROUND });

    await useScenesStore().resetScenes();

    expect(sentTo(request, viewer.set_background_color)).toStrictEqual(["scene_1"]);
  });

  test("connecting twice to the same viewer ends with scene_1 alone", async () => {
    const viewerScenes = new Set<string>();
    mockLastingViewer(viewerScenes);
    await useScenesStore().resetScenes();
    await useScenesStore().createScene("duplicate", "scene_1");

    // The page reloads: a new front connects to the same viewer
    setupActivePinia();
    mockLastingViewer(viewerScenes);
    await useScenesStore().resetScenes();

    expect(useScenesStore().scenes.map((scene) => scene.id)).toStrictEqual(["scene_1"]);
    expect([...viewerScenes]).toStrictEqual(["scene_1"]);
  });
});
