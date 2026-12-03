import type { MeshId } from "@ogw_front/types/identifiers";
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The cells opacity is the opacity of the whole mesh in the viewer: the light actor follows
export function useMeshCellsOpacityLight(): {
  showMeshCellsOpacity: (meshId: MeshId, opacity: Opacity) => void;
} {
  const hybridViewerStore = useHybridViewerStore();

  function showMeshCellsOpacity(meshId: MeshId, opacity: Opacity): void {
    hybridViewerStore.setOpacity(meshId, opacity);
  }

  return { showMeshCellsOpacity };
}
