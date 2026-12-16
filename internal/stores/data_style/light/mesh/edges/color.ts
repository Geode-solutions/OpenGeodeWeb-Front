import type { ColorRGB, ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { meshMainElement } from "@ogw_internal/stores/data_style/light/mesh/light_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The edges colour is the colour of a curve, whose main element they are; on other meshes it colours
// The edges drawn over the polygons
export function useLightMeshEdgesColor(viewerId: ViewerId): {
  setMeshEdgesLightColor: (meshId: MeshId, color: ColorRGBA) => void;
  meshEdgesLightColor: (meshId: MeshId) => ColorRGB | undefined;
} {
  const hybridViewerStore = useHybridViewerStore(viewerId);

  function setMeshEdgesLightColor(meshId: MeshId, color: ColorRGBA): void {
    if (meshMainElement(viewerId, meshId) === "edges") {
      hybridViewerStore.setMeshColor(meshId, color);
      return;
    }
    hybridViewerStore.setEdgesColor(meshId, color);
  }

  // The alpha is not part of it: a curve takes it as its opacity, the edges drawn over other meshes are opaque
  function meshEdgesLightColor(meshId: MeshId): ColorRGB | undefined {
    if (meshMainElement(viewerId, meshId) === "edges") {
      return hybridViewerStore.meshColor(meshId);
    }
    return hybridViewerStore.edgesColor(meshId);
  }

  return { setMeshEdgesLightColor, meshEdgesLightColor };
}
