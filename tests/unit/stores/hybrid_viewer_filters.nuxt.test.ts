// Third party imports
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { DATA_ID, mockViewer, sentTo } from "@ogw_tests/unit/stores/scenes_helpers";
import { disposeSceneScope } from "@ogw_internal/stores/scenes/scene_scope";
import { setupActivePinia } from "@ogw_tests/utils";
import { useHybridViewerFilters } from "@ogw_internal/stores/hybrid_viewer/filters";
import { useScenesStore } from "@ogw_front/stores/scenes";

const SCENES = ["scene_1", "scene_2", "scene_3"];
const SHRINK_FACTOR = 0.5;

describe("hybrid viewer filters", () => {
  beforeEach(() => {
    setupActivePinia();
    // Scene 1 and scene 2 show the data, scene 3 does not
    useScenesStore().importStores({
      scenes: SCENES.map((id) => ({ id, name: id, view_id: `view_${id}` })),
      contents: { scene_1: [DATA_ID], scene_2: [DATA_ID], scene_3: [] },
      links: [],
      lastUsedSceneId: "scene_1",
      counter: SCENES.length,
    });
  });

  afterEach(() => {
    for (const sceneId of SCENES) {
      disposeSceneScope(sceneId);
    }
  });

  test("renders every scene showing the filtered data", async () => {
    const request = mockViewer();

    await useHybridViewerFilters("scene_1").setShrink([DATA_ID], SHRINK_FACTOR);

    const { viewer } = viewer_schemas.opengeodeweb_viewer;
    expect(sentTo(request, viewer.shrink)).toStrictEqual(["scene_1"]);
    expect(sentTo(request, viewer.render)).toStrictEqual(["scene_1", "scene_2"]);
  });
});
