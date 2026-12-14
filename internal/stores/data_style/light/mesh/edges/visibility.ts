import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { meshMainElement } from "@ogw_internal/stores/data_style/light/mesh/light_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The edges visibility is the visibility of a curve, whose main element they are; on other meshes it applies to
// The edges drawn over them
export function useLightMeshEdgesVisibility(viewerId: ViewerId): {
  setMeshEdgesLightVisibility: (meshId: MeshId, visibility: Visibility) => void;
  meshEdgesLightVisibility: (meshId: MeshId) => Visibility | undefined;
} {
  const hybridViewerStore = useHybridViewerStore(viewerId);

  function setMeshEdgesLightVisibility(meshId: MeshId, visibility: Visibility): void {
    if (meshMainElement(viewerId, meshId) === "edges") {
      hybridViewerStore.setVisibility(meshId, visibility);
      return;
    }
    hybridViewerStore.setEdgesVisibility(meshId, visibility);
  }

  function meshEdgesLightVisibility(meshId: MeshId): Visibility | undefined {
    if (meshMainElement(viewerId, meshId) === "edges") {
      return hybridViewerStore.visibility(meshId);
    }
    return hybridViewerStore.edgesVisibility(meshId);
  }

  return { setMeshEdgesLightVisibility, meshEdgesLightVisibility };
}
