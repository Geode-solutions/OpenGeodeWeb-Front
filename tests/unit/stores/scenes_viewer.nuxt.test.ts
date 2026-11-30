// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { fakeStores, mockViewer, sentTo } from "@ogw_tests/unit/stores/scenes_helpers";
import { setSceneColors } from "@ogw_front/utils/default_styles";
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
const BRAND_BACKGROUND = { red: 160, green: 180, blue: 187, alpha: 1 };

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

    await useScenesStore().createScene("empty");

    expect(sentTo(request, viewer.set_background_color)).toStrictEqual(["scene_1"]);
  });
});
