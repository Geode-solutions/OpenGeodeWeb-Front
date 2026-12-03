import type {
  ColorRGBA,
  EdgeWidth,
  Opacity,
  PointSize,
} from "@geode/opengeodeweb-viewer/schema_types";
import type { HybridDb, HybridDbEntry, PartId } from "./vtk_types";
import { requireRenderWindow, useHybridViewerCore } from "./core";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { RGB_MAX } from "./constants";
import { rgbOf } from "@ogw_internal/stores/data_style/light/model/light_colors";
import { setPartsColor } from "./parts";

interface SceneStyles {
  setComponentsColors: (modelId: DataId, colors: Readonly<Record<PartId, ColorRGBA>>) => void;
  setMeshColor: (meshId: DataId, color: ColorRGBA) => void;
  setOpacity: (dataId: DataId, opacity: Opacity) => void;
  setPointSize: (dataId: DataId, size: PointSize) => void;
  setLineWidth: (dataId: DataId, width: EdgeWidth) => void;
  setEdgesColor: (dataId: DataId, color: ColorRGBA) => void;
}

// Applies a style to the entry of a data, then renders; data out of the light view are ignored
function restyleEntry(
  hybridDb: HybridDb,
  dataId: DataId,
  apply: (entry: HybridDbEntry) => void,
): void {
  const entry = hybridDb[dataId];
  if (!entry) {
    return;
  }
  apply(entry);
  const { genericRenderWindow } = useHybridViewerCore();
  requireRenderWindow(genericRenderWindow).getRenderWindow().render();
}

// The styles the viewer applies follow in the light view
function useSceneStyles(hybridDb: HybridDb): SceneStyles {
  function restyle(dataId: DataId, apply: (entry: HybridDbEntry) => void): void {
    restyleEntry(hybridDb, dataId, apply);
  }

  // Every component recolored at once renders once; the light view draws opaque models: the alpha is dropped
  function setComponentsColors(modelId: DataId, colors: Readonly<Record<PartId, ColorRGBA>>): void {
    restyle(modelId, (entry) => {
      for (const [componentId, color] of Object.entries(colors)) {
        setPartsColor(entry, [componentId], rgbOf(color));
      }
    });
  }

  // The alpha of a mesh color is its opacity
  function setMeshColor(meshId: DataId, color: ColorRGBA): void {
    restyle(meshId, (entry) => {
      setPartsColor(entry, [meshId], rgbOf(color));
      entry.actor.getProperty().setOpacity(color.alpha);
    });
  }

  function setOpacity(dataId: DataId, opacity: Opacity): void {
    restyle(dataId, (entry) => {
      entry.actor.getProperty().setOpacity(opacity);
    });
  }

  // A mesh's points size, or a model's, which the viewer gives its corners; also the size of a points overlay
  function setPointSize(dataId: DataId, size: PointSize): void {
    restyle(dataId, (entry) => {
      entry.actor.getProperty().setPointSize(size);
      entry.pointsOverlay?.actor.getProperty().setPointSize(size);
    });
  }

  function setLineWidth(dataId: DataId, width: EdgeWidth): void {
    restyle(dataId, (entry) => {
      entry.actor.getProperty().setLineWidth(width);
    });
  }

  // The edges drawn over the polygons of the light actor, opaque
  function setEdgesColor(dataId: DataId, color: ColorRGBA): void {
    restyle(dataId, (entry) => {
      entry.actor
        .getProperty()
        .setEdgeColor(color.red / RGB_MAX, color.green / RGB_MAX, color.blue / RGB_MAX);
    });
  }

  return {
    setComponentsColors,
    setMeshColor,
    setOpacity,
    setPointSize,
    setLineWidth,
    setEdgesColor,
  };
}

export { restyleEntry, useSceneStyles };
