import type { MeshId } from "@ogw_front/types/identifiers";
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The polygons opacity is the opacity of the whole mesh in the viewer: the light actor follows
export function useLightMeshPolygonsOpacity(): {
  setLightMeshPolygonsOpacity: (meshId: MeshId, opacity: Opacity) => void;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightMeshPolygonsOpacity(meshId: MeshId, opacity: Opacity): void {
    hybridViewerStore.setOpacity(meshId, opacity);
  }

  return { setLightMeshPolygonsOpacity };
}
