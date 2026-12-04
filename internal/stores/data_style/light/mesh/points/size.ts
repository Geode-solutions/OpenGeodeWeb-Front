import type { MeshId } from "@ogw_front/types/identifiers";
import type { PointSize } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The viewer gives the points size to the main actor of every mesh
export function useLightMeshPointsSize(): {
  setLightMeshPointsSize: (meshId: MeshId, size: PointSize) => void;
  lightMeshPointsSize: (meshId: MeshId) => PointSize | undefined;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightMeshPointsSize(meshId: MeshId, size: PointSize): void {
    hybridViewerStore.setPointSize(meshId, size);
  }

  function lightMeshPointsSize(meshId: MeshId): PointSize | undefined {
    return hybridViewerStore.pointSize(meshId);
  }

  return { setLightMeshPointsSize, lightMeshPointsSize };
}
