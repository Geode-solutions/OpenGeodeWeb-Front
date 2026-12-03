import type { ColorRGBA, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The mesh-wide visibility and colour style the whole mesh in the viewer: the light actor follows
export function useMeshBaseLight(): {
  showMeshVisibility: (meshId: MeshId, visibility: Visibility) => void;
  showMeshColor: (meshId: MeshId, color: ColorRGBA) => void;
} {
  const hybridViewerStore = useHybridViewerStore();

  function showMeshVisibility(meshId: MeshId, visibility: Visibility): void {
    hybridViewerStore.setVisibility(meshId, visibility);
  }

  function showMeshColor(meshId: MeshId, color: ColorRGBA): void {
    hybridViewerStore.setMeshColor(meshId, color);
  }

  return { showMeshVisibility, showMeshColor };
}
