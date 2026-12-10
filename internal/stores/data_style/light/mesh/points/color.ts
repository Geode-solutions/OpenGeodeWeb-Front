import type { ColorRGB, ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import { meshMainElement } from "@ogw_internal/stores/data_style/light/mesh/light_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// The points colour is the colour of a point set, whose main element they are; on other meshes it applies to
// The points drawn over them
export function useLightMeshPointsColor(): {
  setMeshPointsLightColor: (meshId: MeshId, color: ColorRGBA) => void;
  meshPointsLightColor: (meshId: MeshId) => ColorRGB | undefined;
} {
  const hybridViewerStore = useHybridViewerStore();

  function setMeshPointsLightColor(meshId: MeshId, color: ColorRGBA): void {
    if (meshMainElement(meshId) === "points") {
      hybridViewerStore.setMeshColor(meshId, color);
      return;
    }
    hybridViewerStore.setPointsColor(meshId, color);
  }

  function meshPointsLightColor(meshId: MeshId): ColorRGB | undefined {
    if (meshMainElement(meshId) === "points") {
      return hybridViewerStore.meshColor(meshId);
    }
    return hybridViewerStore.pointsColor(meshId);
  }

  return { setMeshPointsLightColor, meshPointsLightColor };
}
