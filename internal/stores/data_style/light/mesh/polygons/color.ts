import type { ColorRGB, ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The polygons colour is the colour of the whole mesh in the viewer: the light actor follows
export function useLightMeshPolygonsColor(viewerId: ViewerId): {
  setMeshPolygonsLightColor: (meshId: MeshId, color: ColorRGBA) => void;
  meshPolygonsLightColor: (meshId: MeshId) => ColorRGB | undefined;
} {
  const hybridViewerStore = useHybridViewerStore(viewerId);

  function setMeshPolygonsLightColor(meshId: MeshId, color: ColorRGBA): void {
    hybridViewerStore.setMeshColor(meshId, color);
  }

  function meshPolygonsLightColor(meshId: MeshId): ColorRGB | undefined {
    return hybridViewerStore.meshColor(meshId);
  }

  return { setMeshPolygonsLightColor, meshPolygonsLightColor };
}
