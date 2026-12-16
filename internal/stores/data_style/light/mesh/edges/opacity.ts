import type { MeshId } from "@ogw_front/types/identifiers";
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { meshMainElement } from "@ogw_internal/stores/data_style/light/mesh/light_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The viewer gives the edges opacity to the mesh's main actor only when edges are its main element
// (a curve); otherwise they style an overlay the light view does not draw
export function useLightMeshEdgesOpacity(viewerId: ViewerId): {
  setMeshEdgesLightOpacity: (meshId: MeshId, opacity: Opacity) => void;
  meshEdgesLightOpacity: (meshId: MeshId) => Opacity | undefined;
} {
  const hybridViewerStore = useHybridViewerStore(viewerId);

  function setMeshEdgesLightOpacity(meshId: MeshId, opacity: Opacity): void {
    if (meshMainElement(viewerId, meshId) === "edges") {
      hybridViewerStore.setOpacity(meshId, opacity);
    }
  }

  function meshEdgesLightOpacity(meshId: MeshId): Opacity | undefined {
    if (meshMainElement(viewerId, meshId) !== "edges") {
      return undefined;
    }
    return hybridViewerStore.opacity(meshId);
  }

  return { setMeshEdgesLightOpacity, meshEdgesLightOpacity };
}
