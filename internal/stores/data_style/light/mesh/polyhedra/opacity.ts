import type { MeshId } from "@ogw_front/types/identifiers";
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The polyhedra opacity is the opacity of the whole mesh in the viewer: the light actor follows
export function useMeshPolyhedraOpacityLight(): {
  showMeshPolyhedraOpacity: (meshId: MeshId, opacity: Opacity) => void;
} {
  const hybridViewerStore = useHybridViewerStore();

  function showMeshPolyhedraOpacity(meshId: MeshId, opacity: Opacity): void {
    hybridViewerStore.setOpacity(meshId, opacity);
  }

  return { showMeshPolyhedraOpacity };
}
