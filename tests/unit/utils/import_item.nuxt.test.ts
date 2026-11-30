// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import {
  DATA_ID,
  DATA_ITEM,
  fakeStores,
  mockData,
  mockViewer,
  sentTo,
} from "@ogw_tests/unit/stores/scenes_helpers";
import { importItem } from "@ogw_front/utils/import_item";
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

describe("import item", () => {
  beforeEach(() => {
    setupActivePinia();
    fakeStores.clear();
  });

  test("importItem adds the data to the given scene only", async () => {
    const request = mockViewer();
    mockData();
    const scenesStore = useScenesStore();
    await scenesStore.createScene("empty");
    await scenesStore.createScene("duplicate", "scene_1");

    await importItem({ ...DATA_ITEM }, "scene_2");

    expect(scenesStore.contents).toStrictEqual({ scene_1: [], scene_2: [DATA_ID] });
    expect(sentTo(request, viewer.add_to_scene)).toStrictEqual(["scene_2"]);
  });
});
