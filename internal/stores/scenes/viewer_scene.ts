// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import type { SceneId } from "./types";
import { afterViewerReset } from "@ogw_front/composables/viewer_reset";
import { useViewerStore } from "@ogw_front/stores/viewer";

// A new viewer scene draws the app colors, not its own
async function openViewerScene(sceneId: SceneId): Promise<string> {
  const viewerStore = useViewerStore();
  const { view_id } = await viewerStore.request({
    schema: viewer_schemas.opengeodeweb_viewer.viewer.create_scene,
    params: { scene_id: sceneId },
  });
  await afterViewerReset(viewerStore.request, sceneId);
  return view_id;
}

export { openViewerScene };
