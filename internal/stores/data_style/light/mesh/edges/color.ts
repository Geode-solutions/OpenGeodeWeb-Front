import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import { meshMainElement } from "@ogw_internal/stores/data_style/light/mesh/light_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The edges colour is the colour of a curve, whose main element they are; on other meshes it colours
// The edges drawn over the polygons
export function useLightMeshEdgesColor(): {
  setLightMeshEdgesColor: (meshId: MeshId, color: ColorRGBA) => void;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightMeshEdgesColor(meshId: MeshId, color: ColorRGBA): void {
    if (meshMainElement(meshId) === "edges") {
      hybridViewerStore.setMeshColor(meshId, color);
      return;
    }
    hybridViewerStore.setEdgesColor(meshId, color);
  }

  return { setLightMeshEdgesColor };
}
