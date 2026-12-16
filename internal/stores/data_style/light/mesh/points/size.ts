import type { MeshId } from "@ogw_front/types/identifiers";
import type { PointSize } from "@geode/opengeodeweb-viewer/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The viewer gives the points size to the main actor of every mesh
export function useLightMeshPointsSize(viewerId: ViewerId): {
  setMeshPointsLightSize: (meshId: MeshId, size: PointSize) => void;
  meshPointsLightSize: (meshId: MeshId) => PointSize | undefined;
} {
  const hybridViewerStore = useHybridViewerStore(viewerId);

  function setMeshPointsLightSize(meshId: MeshId, size: PointSize): void {
    hybridViewerStore.setPointSize(meshId, size);
  }

  function meshPointsLightSize(meshId: MeshId): PointSize | undefined {
    return hybridViewerStore.pointSize(meshId);
  }

  return { setMeshPointsLightSize, meshPointsLightSize };
}
