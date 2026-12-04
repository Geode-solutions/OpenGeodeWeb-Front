import type { ColorRGB, ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The polyhedra colour is the colour of the whole mesh in the viewer: the light actor follows
export function useLightMeshPolyhedraColor(): {
  setLightMeshPolyhedraColor: (meshId: MeshId, color: ColorRGBA) => void;
  lightMeshPolyhedraColor: (meshId: MeshId) => ColorRGB | undefined;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightMeshPolyhedraColor(meshId: MeshId, color: ColorRGBA): void {
    hybridViewerStore.setMeshColor(meshId, color);
  }

  function lightMeshPolyhedraColor(meshId: MeshId): ColorRGB | undefined {
    return hybridViewerStore.meshColor(meshId);
  }

  return { setLightMeshPolyhedraColor, lightMeshPolyhedraColor };
}
