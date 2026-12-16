import type { ColorRGB, ColorRGBA, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The mesh-wide visibility and colour style the whole mesh in the viewer: the light actor follows
export function useLightMeshBase(viewerId: ViewerId): {
  setMeshLightVisibility: (meshId: MeshId, visibility: Visibility) => void;
  meshLightVisibility: (meshId: MeshId) => Visibility | undefined;
  setMeshLightColor: (meshId: MeshId, color: ColorRGBA) => void;
  meshLightColor: (meshId: MeshId) => ColorRGB | undefined;
} {
  const hybridViewerStore = useHybridViewerStore(viewerId);

  function setMeshLightVisibility(meshId: MeshId, visibility: Visibility): void {
    hybridViewerStore.setVisibility(meshId, visibility);
  }

  function setMeshLightColor(meshId: MeshId, color: ColorRGBA): void {
    hybridViewerStore.setMeshColor(meshId, color);
  }

  function meshLightVisibility(meshId: MeshId): Visibility | undefined {
    return hybridViewerStore.visibility(meshId);
  }

  function meshLightColor(meshId: MeshId): ColorRGB | undefined {
    return hybridViewerStore.meshColor(meshId);
  }

  return { setMeshLightVisibility, setMeshLightColor, meshLightVisibility, meshLightColor };
}
