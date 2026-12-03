import type { MeshId } from "@ogw_front/types/identifiers";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The polygons visibility shows or hides the whole mesh in the viewer: the light actor follows
export function useLightMeshPolygonsVisibility(): {
  setLightMeshPolygonsVisibility: (meshId: MeshId, visibility: Visibility) => void;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightMeshPolygonsVisibility(meshId: MeshId, visibility: Visibility): void {
    hybridViewerStore.setVisibility(meshId, visibility);
  }

  return { setLightMeshPolygonsVisibility };
}
