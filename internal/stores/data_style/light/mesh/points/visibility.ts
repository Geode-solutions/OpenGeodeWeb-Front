import type { MeshId } from "@ogw_front/types/identifiers";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { meshMainElement } from "@ogw_internal/stores/data_style/light/mesh/light_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The viewer gives the points visibility to the mesh's main actor only when points are its main element
// (a point set); otherwise they style an overlay the light view does not draw
export function useLightMeshPointsVisibility(): {
  setLightMeshPointsVisibility: (meshId: MeshId, visibility: Visibility) => void;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightMeshPointsVisibility(meshId: MeshId, visibility: Visibility): void {
    if (meshMainElement(meshId) === "points") {
      hybridViewerStore.setVisibility(meshId, visibility);
    }
  }

  return { setLightMeshPointsVisibility };
}
