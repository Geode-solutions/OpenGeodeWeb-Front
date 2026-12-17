import type { EdgeWidth } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The viewer gives the edges width to the main actor of every mesh
export function useLightMeshEdgesWidth(viewerId: ViewerId): {
  setMeshEdgesLightWidth: (meshId: MeshId, width: EdgeWidth) => void;
  meshEdgesLightWidth: (meshId: MeshId) => EdgeWidth | undefined;
} {
  const hybridViewerStore = useHybridViewerStore(viewerId);

  function setMeshEdgesLightWidth(meshId: MeshId, width: EdgeWidth): void {
    hybridViewerStore.setLineWidth(meshId, width);
  }

  function meshEdgesLightWidth(meshId: MeshId): EdgeWidth | undefined {
    return hybridViewerStore.lineWidth(meshId);
  }

  return { setMeshEdgesLightWidth, meshEdgesLightWidth };
}
