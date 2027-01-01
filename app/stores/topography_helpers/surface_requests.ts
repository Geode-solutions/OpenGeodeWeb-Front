import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import type { Ref } from "vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { ignoreError } from "@ogw_front/stores/basemap_helpers/viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const { mesh, viewer } = viewer_schemas.opengeodeweb_viewer;

type SurfaceRequest = (viewerId: ViewerId, dataId: DataId) => Promise<void>;

interface SurfaceRequests {
  addHidden: SurfaceRequest;
  show: SurfaceRequest;
  hide: SurfaceRequest;
  // The last opacity chosen
  sendOpacity: SurfaceRequest;
}

// What one viewer is asked for one surface. None of them renders it
function useSurfaceRequests(opacity: Ref<Opacity>): SurfaceRequests {
  const viewerStore = useViewerStore();

  async function show(viewer_id: ViewerId, id: DataId): Promise<void> {
    const params = { viewer_id, id, visibility: true };
    await viewerStore.request({ schema: mesh.visibility, params });
  }

  async function hide(viewer_id: ViewerId, id: DataId): Promise<void> {
    const params = { viewer_id, id, visibility: false };
    await viewerStore.request({ schema: mesh.visibility, params }).catch(ignoreError);
  }

  // The viewer shows what it is given: hidden without waiting for its answer, before anything renders it
  async function addHidden(viewer_id: ViewerId, id: DataId): Promise<void> {
    const params = { viewer_id, id };
    await Promise.all([
      viewerStore.request({ schema: viewer.add_to_viewer, params }),
      hide(viewer_id, id),
    ]);
  }

  async function sendOpacity(viewer_id: ViewerId, id: DataId): Promise<void> {
    const params = { viewer_id, id, opacity: opacity.value };
    await viewerStore.request({ schema: mesh.polygons.opacity, params });
  }

  return { addHidden, show, hide, sendOpacity };
}

export type { SurfaceRequest };
export { useSurfaceRequests };
