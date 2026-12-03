import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import { meshMainElement } from "@ogw_internal/stores/data_style/light/mesh/light_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The viewer gives the points colour to the mesh's main actor only when points are its main element
// (a point set); otherwise they style an overlay the light view does not draw
export function useLightMeshPointsColor(): {
  setLightMeshPointsColor: (meshId: MeshId, color: ColorRGBA) => void;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightMeshPointsColor(meshId: MeshId, color: ColorRGBA): void {
    if (meshMainElement(meshId) === "points") {
      hybridViewerStore.setMeshColor(meshId, color);
    }
  }

  return { setLightMeshPointsColor };
}
