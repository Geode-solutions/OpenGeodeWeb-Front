import type { MeshId } from "@ogw_front/types/identifiers";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The cells visibility shows or hides the whole mesh in the viewer: the light actor follows
export function useLightMeshCellsVisibility(): {
  setMeshCellsLightVisibility: (meshId: MeshId, visibility: Visibility) => void;
  meshCellsLightVisibility: (meshId: MeshId) => Visibility | undefined;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setMeshCellsLightVisibility(meshId: MeshId, visibility: Visibility): void {
    hybridViewerStore.setVisibility(meshId, visibility);
  }

  function meshCellsLightVisibility(meshId: MeshId): Visibility | undefined {
    return hybridViewerStore.visibility(meshId);
  }

  return { setMeshCellsLightVisibility, meshCellsLightVisibility };
}
