import type { MeshId } from "@ogw_front/types/identifiers";
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The cells opacity is the opacity of the whole mesh in the viewer: the light actor follows
export function useLightMeshCellsOpacity(): {
  setLightMeshCellsOpacity: (meshId: MeshId, opacity: Opacity) => void;
  lightMeshCellsOpacity: (meshId: MeshId) => Opacity | undefined;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightMeshCellsOpacity(meshId: MeshId, opacity: Opacity): void {
    hybridViewerStore.setOpacity(meshId, opacity);
  }

  function lightMeshCellsOpacity(meshId: MeshId): Opacity | undefined {
    return hybridViewerStore.opacity(meshId);
  }

  return { setLightMeshCellsOpacity, lightMeshCellsOpacity };
}
