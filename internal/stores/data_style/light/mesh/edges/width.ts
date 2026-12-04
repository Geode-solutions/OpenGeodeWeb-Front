import type { EdgeWidth } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The viewer gives the edges width to the main actor of every mesh
export function useLightMeshEdgesWidth(): {
  setLightMeshEdgesWidth: (meshId: MeshId, width: EdgeWidth) => void;
  lightMeshEdgesWidth: (meshId: MeshId) => EdgeWidth | undefined;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightMeshEdgesWidth(meshId: MeshId, width: EdgeWidth): void {
    hybridViewerStore.setLineWidth(meshId, width);
  }

  function lightMeshEdgesWidth(meshId: MeshId): EdgeWidth | undefined {
    return hybridViewerStore.lineWidth(meshId);
  }

  return { setLightMeshEdgesWidth, lightMeshEdgesWidth };
}
