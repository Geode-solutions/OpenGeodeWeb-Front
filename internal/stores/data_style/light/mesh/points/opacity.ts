import type { MeshId } from "@ogw_front/types/identifiers";
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import { meshMainElement } from "@ogw_internal/stores/data_style/light/mesh/light_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The points opacity is the opacity of a point set, whose main element they are; on other meshes it applies to
// The points drawn over them
export function useLightMeshPointsOpacity(): {
  setLightMeshPointsOpacity: (meshId: MeshId, opacity: Opacity) => void;
  lightMeshPointsOpacity: (meshId: MeshId) => Opacity | undefined;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightMeshPointsOpacity(meshId: MeshId, opacity: Opacity): void {
    if (meshMainElement(meshId) === "points") {
      hybridViewerStore.setOpacity(meshId, opacity);
      return;
    }
    hybridViewerStore.setPointsOpacity(meshId, opacity);
  }

  function lightMeshPointsOpacity(meshId: MeshId): Opacity | undefined {
    if (meshMainElement(meshId) === "points") {
      return hybridViewerStore.opacity(meshId);
    }
    return hybridViewerStore.pointsOpacity(meshId);
  }

  return { setLightMeshPointsOpacity, lightMeshPointsOpacity };
}
