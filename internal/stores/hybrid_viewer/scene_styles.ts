import type { ColorRGBA, PointSize } from "@geode/opengeodeweb-viewer/schema_types";
import type { HybridDb, PartId } from "./vtk_types";
import { requireRenderWindow, useHybridViewerCore } from "./core";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { MeshLightStyle } from "@ogw_internal/stores/data_style/mesh/light_style";
import { rgbOf } from "@ogw_internal/stores/data_style/model/light_colors";
import { setPartsColor } from "./parts";

// A style the viewer applied to a mesh: the colour's alpha is its opacity
type MeshStyleChange = Readonly<
  Partial<Omit<MeshLightStyle, "color">> & {
    color?: ColorRGBA;
  }
>;

function render(): void {
  const { genericRenderWindow } = useHybridViewerCore();
  requireRenderWindow(genericRenderWindow).getRenderWindow().render();
}

// The styles the viewer applies follow in the light view; data out of it are ignored
function useSceneStyles(hybridDb: HybridDb): {
  setComponentsColors: (modelId: DataId, colors: Readonly<Record<PartId, ColorRGBA>>) => void;
  setMeshStyle: (meshId: DataId, style: MeshStyleChange) => void;
  setPointSize: (dataId: DataId, size: PointSize) => void;
} {
  // Every component recolored at once renders once; the light view draws opaque models: the alpha is dropped
  function setComponentsColors(modelId: DataId, colors: Readonly<Record<PartId, ColorRGBA>>): void {
    const entry = hybridDb[modelId];
    if (!entry) {
      return;
    }
    for (const [componentId, color] of Object.entries(colors)) {
      setPartsColor(entry, [componentId], rgbOf(color));
    }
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

  // A model's points size, which the viewer gives its corners
  function setPointSize(dataId: DataId, size: PointSize): void {
    const entry = hybridDb[dataId];
    if (!entry) {
      return;
    }
    entry.actor.getProperty().setPointSize(size);
    render();
  }

  return { setComponentsColors, setMeshStyle, setPointSize };
}

export { useSceneStyles };
export type { MeshStyleChange };
