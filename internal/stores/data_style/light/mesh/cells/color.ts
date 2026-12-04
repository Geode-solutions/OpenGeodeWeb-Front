import type { ColorRGB, ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The cells colour is the colour of the whole mesh in the viewer: the light actor follows
export function useLightMeshCellsColor(): {
  setLightMeshCellsColor: (meshId: MeshId, color: ColorRGBA) => void;
  lightMeshCellsColor: (meshId: MeshId) => ColorRGB | undefined;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setLightMeshCellsColor(meshId: MeshId, color: ColorRGBA): void {
    hybridViewerStore.setMeshColor(meshId, color);
  }

  function lightMeshCellsColor(meshId: MeshId): ColorRGB | undefined {
    return hybridViewerStore.meshColor(meshId);
  }

  return { setLightMeshCellsColor, lightMeshCellsColor };
}
