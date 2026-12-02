import type { HybridDb, PartId } from "./vtk_types";
import { requireRenderWindow, useHybridViewerCore } from "./core";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { rgbOf } from "@ogw_internal/stores/data_style/model/light_colors";
import { setPartsColor } from "./parts";

// A style the viewer applied to a mesh: the colour's alpha is its opacity
type MeshStyleChange = Readonly<{
  color?: ColorRGBA;
  opacity?: number;
  pointSize?: number;
  lineWidth?: number;
}>;

function render(): void {
  const { genericRenderWindow } = useHybridViewerCore();
  requireRenderWindow(genericRenderWindow).getRenderWindow().render();
}

// The styles the viewer applies follow in the light view; data out of it are ignored
function useSceneStyles(hybridDb: HybridDb): {
  setComponentsColor: (modelId: DataId, componentIds: readonly PartId[], color: ColorRGBA) => void;
  setMeshStyle: (meshId: DataId, style: MeshStyleChange) => void;
} {
  // The light view draws opaque models: the alpha is dropped
  function setComponentsColor(
    modelId: DataId,
    componentIds: readonly PartId[],
    color: ColorRGBA,
  ): void {
    const entry = hybridDb[modelId];
    if (!entry) {
      return;
    }
    setPartsColor(entry, componentIds, rgbOf(color));
    render();
  }

  function setMeshStyle(
    meshId: DataId,
    { color, opacity, pointSize, lineWidth }: MeshStyleChange,
  ): void {
    const entry = hybridDb[meshId];
    if (!entry) {
      return;
    }
    const property = entry.actor.getProperty();
    if (color) {
      setPartsColor(entry, [meshId], rgbOf(color));
      property.setOpacity(color.alpha);
    }
    if (opacity !== undefined) {
      property.setOpacity(opacity);
    }
    if (pointSize !== undefined) {
      property.setPointSize(pointSize);
    }
    if (lineWidth !== undefined) {
      property.setLineWidth(lineWidth);
    }
    render();
  }

  return { setComponentsColor, setMeshStyle };
}

export { useSceneStyles };
export type { MeshStyleChange };
