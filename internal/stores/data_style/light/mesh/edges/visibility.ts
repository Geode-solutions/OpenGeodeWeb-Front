import type { MeshId } from "@ogw_front/types/identifiers";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { meshMainElement } from "@ogw_internal/stores/data_style/light/mesh/light_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The edges visibility is the visibility of a curve, whose main element they are; on other meshes it applies to
// The edges drawn over them
export function useLightMeshEdgesVisibility(): {
  setLightMeshEdgesVisibility: (meshId: MeshId, visibility: Visibility) => void;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightMeshEdgesVisibility(meshId: MeshId, visibility: Visibility): void {
    if (meshMainElement(meshId) === "edges") {
      hybridViewerStore.setVisibility(meshId, visibility);
      return;
    }
    hybridViewerStore.setEdgesVisibility(meshId, visibility);
  }

  return { setLightMeshEdgesVisibility };
}
