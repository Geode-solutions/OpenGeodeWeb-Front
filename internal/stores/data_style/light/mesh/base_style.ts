import type { ColorRGB, ColorRGBA, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The mesh-wide visibility and colour style the whole mesh in the viewer: the light actor follows
export function useLightMeshBase(): {
  setLightMeshVisibility: (meshId: MeshId, visibility: Visibility) => void;
  lightMeshVisibility: (meshId: MeshId) => Visibility | undefined;
  setLightMeshColor: (meshId: MeshId, color: ColorRGBA) => void;
  lightMeshColor: (meshId: MeshId) => ColorRGB | undefined;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightMeshVisibility(meshId: MeshId, visibility: Visibility): void {
    hybridViewerStore.setVisibility(meshId, visibility);
  }

  function setLightMeshColor(meshId: MeshId, color: ColorRGBA): void {
    hybridViewerStore.setMeshColor(meshId, color);
  }

  function lightMeshVisibility(meshId: MeshId): Visibility | undefined {
    return hybridViewerStore.visibility(meshId);
  }

  function lightMeshColor(meshId: MeshId): ColorRGB | undefined {
    return hybridViewerStore.meshColor(meshId);
  }

  return { setLightMeshVisibility, setLightMeshColor, lightMeshVisibility, lightMeshColor };
}
