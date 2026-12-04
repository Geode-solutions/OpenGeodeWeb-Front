import type { MeshId } from "@ogw_front/types/identifiers";
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The polyhedra opacity is the opacity of the whole mesh in the viewer: the light actor follows
export function useLightMeshPolyhedraOpacity(): {
  setLightMeshPolyhedraOpacity: (meshId: MeshId, opacity: Opacity) => void;
  lightMeshPolyhedraOpacity: (meshId: MeshId) => Opacity | undefined;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightMeshPolyhedraOpacity(meshId: MeshId, opacity: Opacity): void {
    hybridViewerStore.setOpacity(meshId, opacity);
  }

  function lightMeshPolyhedraOpacity(meshId: MeshId): Opacity | undefined {
    return hybridViewerStore.opacity(meshId);
  }

  return { setLightMeshPolyhedraOpacity, lightMeshPolyhedraOpacity };
}
