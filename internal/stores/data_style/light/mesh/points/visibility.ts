import type { MeshId } from "@ogw_front/types/identifiers";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { meshMainElement } from "@ogw_internal/stores/data_style/light/mesh/light_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The points visibility is the visibility of a point set, whose main element they are; on other meshes it applies to
// The points drawn over them
export function useLightMeshPointsVisibility(): {
  setMeshPointsLightVisibility: (meshId: MeshId, visibility: Visibility) => void;
  meshPointsLightVisibility: (meshId: MeshId) => Visibility | undefined;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setMeshPointsLightVisibility(meshId: MeshId, visibility: Visibility): void {
    if (meshMainElement(meshId) === "points") {
      hybridViewerStore.setVisibility(meshId, visibility);
      return;
    }
    hybridViewerStore.setPointsVisibility(meshId, visibility);
  }

  function meshPointsLightVisibility(meshId: MeshId): Visibility | undefined {
    if (meshMainElement(meshId) === "points") {
      return hybridViewerStore.visibility(meshId);
    }
    return hybridViewerStore.pointsVisibility(meshId);
  }

  return { setMeshPointsLightVisibility, meshPointsLightVisibility };
}
