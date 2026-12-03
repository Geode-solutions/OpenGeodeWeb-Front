import type { MeshId } from "@ogw_front/types/identifiers";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { meshMainElement } from "@ogw_internal/stores/data_style/light/mesh/light_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The viewer gives the edges visibility to the mesh's main actor only when edges are its main element
// (a curve); otherwise they style an overlay the light view does not draw
export function useLightMeshEdgesVisibility(): {
  setLightMeshEdgesVisibility: (meshId: MeshId, visibility: Visibility) => void;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightMeshEdgesVisibility(meshId: MeshId, visibility: Visibility): void {
    if (meshMainElement(meshId) === "edges") {
      hybridViewerStore.setVisibility(meshId, visibility);
    }
  }

  return { setLightMeshEdgesVisibility };
}
