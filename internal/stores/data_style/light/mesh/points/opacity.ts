import type { MeshId } from "@ogw_front/types/identifiers";
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { meshMainElement } from "@ogw_internal/stores/data_style/light/mesh/light_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The points opacity is the opacity of a point set, whose main element they are; on other meshes it applies to
// The points drawn over them
export function useLightMeshPointsOpacity(viewerId: ViewerId): {
  setMeshPointsLightOpacity: (meshId: MeshId, opacity: Opacity) => void;
  meshPointsLightOpacity: (meshId: MeshId) => Opacity | undefined;
} {
  const hybridViewerStore = useHybridViewerStore(viewerId);

  function setMeshPointsLightOpacity(meshId: MeshId, opacity: Opacity): void {
    if (meshMainElement(viewerId, meshId) === "points") {
      hybridViewerStore.setOpacity(meshId, opacity);
      return;
    }
    hybridViewerStore.setPointsOpacity(meshId, opacity);
  }

  function meshPointsLightOpacity(meshId: MeshId): Opacity | undefined {
    if (meshMainElement(viewerId, meshId) === "points") {
      return hybridViewerStore.opacity(meshId);
    }
    return hybridViewerStore.pointsOpacity(meshId);
  }

  return { setMeshPointsLightOpacity, meshPointsLightOpacity };
}
