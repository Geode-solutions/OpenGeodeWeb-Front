import type { MeshId } from "@ogw_front/types/identifiers";
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The polygons opacity is the opacity of the whole mesh in the viewer: the light actor follows
export function useLightMeshPolygonsOpacity(): {
  setMeshPolygonsLightOpacity: (meshId: MeshId, opacity: Opacity) => void;
  meshPolygonsLightOpacity: (meshId: MeshId) => Opacity | undefined;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setMeshPolygonsLightOpacity(meshId: MeshId, opacity: Opacity): void {
    hybridViewerStore.setOpacity(meshId, opacity);
  }

  function meshPolygonsLightOpacity(meshId: MeshId): Opacity | undefined {
    return hybridViewerStore.opacity(meshId);
  }

  return { setMeshPolygonsLightOpacity, meshPolygonsLightOpacity };
}
