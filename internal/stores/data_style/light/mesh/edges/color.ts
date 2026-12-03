import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import { meshMainElement } from "@ogw_internal/stores/data_style/light/mesh/light_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The viewer gives the edges colour to the mesh's main actor only when edges are its main element
// (a curve); otherwise they style an overlay the light view does not draw
export function useLightMeshEdgesColor(): {
  setLightMeshEdgesColor: (meshId: MeshId, color: ColorRGBA) => void;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightMeshEdgesColor(meshId: MeshId, color: ColorRGBA): void {
    if (meshMainElement(meshId) === "edges") {
      hybridViewerStore.setMeshColor(meshId, color);
    }
  }

  return { setLightMeshEdgesColor };
}
