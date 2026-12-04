// Local imports
import type { ViewerId } from "./types";
import { afterViewerReset } from "@ogw_front/composables/viewer_reset";
import { useViewerStore } from "@ogw_front/stores/viewer";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// A new viewer draws the app colors, not its own
async function openViewer(viewerId: ViewerId): Promise<string> {
  const viewerStore = useViewerStore();
  const { view_id } = await viewerStore.request({
    schema: viewer_schemas.opengeodeweb_viewer.viewer.create_viewer,
    params: { viewer_id: viewerId },
  });
  await afterViewerReset(viewerStore.request, viewerId);
  return view_id;
}

// Deletes a viewer the front no longer lists
async function deleteViewer(viewerId: ViewerId): Promise<void> {
  await useViewerStore().request({
    schema: viewer_schemas.opengeodeweb_viewer.viewer.delete_viewer,
    params: { viewer_id: viewerId },
  });
}

export { deleteViewer, openViewer };
