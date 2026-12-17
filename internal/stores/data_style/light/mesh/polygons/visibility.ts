import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The polygons visibility shows or hides the whole mesh in the viewer: the light actor follows
export function useLightMeshPolygonsVisibility(viewerId: ViewerId): {
  setMeshPolygonsLightVisibility: (meshId: MeshId, visibility: Visibility) => void;
  meshPolygonsLightVisibility: (meshId: MeshId) => Visibility | undefined;
} {
  const hybridViewerStore = useHybridViewerStore(viewerId);

  function setMeshPolygonsLightVisibility(meshId: MeshId, visibility: Visibility): void {
    hybridViewerStore.setVisibility(meshId, visibility);
  }

  function meshPolygonsLightVisibility(meshId: MeshId): Visibility | undefined {
    return hybridViewerStore.visibility(meshId);
  }

  return { setMeshPolygonsLightVisibility, meshPolygonsLightVisibility };
}
