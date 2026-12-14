import type { MeshId } from "@ogw_front/types/identifiers";
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The polyhedra opacity is the opacity of the whole mesh in the viewer: the light actor follows
export function useLightMeshPolyhedraOpacity(viewerId: ViewerId): {
  setMeshPolyhedraLightOpacity: (meshId: MeshId, opacity: Opacity) => void;
  meshPolyhedraLightOpacity: (meshId: MeshId) => Opacity | undefined;
} {
  const hybridViewerStore = useHybridViewerStore(viewerId);

  function setMeshPolyhedraLightOpacity(meshId: MeshId, opacity: Opacity): void {
    hybridViewerStore.setOpacity(meshId, opacity);
  }

  function meshPolyhedraLightOpacity(meshId: MeshId): Opacity | undefined {
    return hybridViewerStore.opacity(meshId);
  }

  return { setMeshPolyhedraLightOpacity, meshPolyhedraLightOpacity };
}
