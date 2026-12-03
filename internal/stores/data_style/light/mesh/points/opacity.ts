import type { MeshId } from "@ogw_front/types/identifiers";
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import { meshMainElement } from "@ogw_internal/stores/data_style/light/mesh/light_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The viewer gives the points opacity to the mesh's main actor only when points are its main element
// (a point set); otherwise they style an overlay the light view does not draw
export function useLightMeshPointsOpacity(): {
  setLightMeshPointsOpacity: (meshId: MeshId, opacity: Opacity) => void;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightMeshPointsOpacity(meshId: MeshId, opacity: Opacity): void {
    if (meshMainElement(meshId) === "points") {
      hybridViewerStore.setOpacity(meshId, opacity);
    }
  }

  return { setLightMeshPointsOpacity };
}
