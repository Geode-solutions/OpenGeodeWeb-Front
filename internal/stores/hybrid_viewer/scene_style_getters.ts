import type {
  ColorRGB,
  EdgeWidth,
  Opacity,
  PointSize,
  Visibility,
} from "@geode/opengeodeweb-viewer/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { PartId } from "./vtk_types";
import { RGB_MAX } from "./constants";
import { useHybridDb } from "./hybrid_db";

// The styles the light view draws, read back from its actors; data out of the light view has none

// VTK keeps colors in [0, 1]
function rgbFromUnit([red = 0, green = 0, blue = 0]: readonly number[]): ColorRGB {
  return {
    red: Math.round(red * RGB_MAX),
    green: Math.round(green * RGB_MAX),
    blue: Math.round(blue * RGB_MAX),
  };
}

// The color of a mesh's cells: its whole light actor
function meshColor(meshId: DataId): ColorRGB | undefined {
  return useHybridDb()[meshId]?.parts[meshId]?.color;
}

// The color of the edges drawn over the light actor
function edgesColor(dataId: DataId): ColorRGB | undefined {
  const entry = useHybridDb()[dataId];
  return entry && rgbFromUnit(entry.actor.getProperty().getEdgeColor());
}

// The visibility set on the data, whatever its parts
function visibility(dataId: DataId): Visibility | undefined {
  return useHybridDb()[dataId]?.modelVisible;
}

function opacity(dataId: DataId): Opacity | undefined {
  return useHybridDb()[dataId]?.actor.getProperty().getOpacity();
}

function pointSize(dataId: DataId): PointSize | undefined {
  return useHybridDb()[dataId]?.actor.getProperty().getPointSize();
}

function lineWidth(dataId: DataId): EdgeWidth | undefined {
  return useHybridDb()[dataId]?.actor.getProperty().getLineWidth();
}

function edgesVisibility(dataId: DataId): Visibility | undefined {
  return useHybridDb()[dataId]?.actor.getProperty().getEdgeVisibility();
}

function componentColor(modelId: DataId, componentId: PartId): ColorRGB | undefined {
  return useHybridDb()[modelId]?.parts[componentId]?.color;
}

function componentVisibility(modelId: DataId, componentId: PartId): Visibility | undefined {
  return useHybridDb()[modelId]?.parts[componentId]?.componentVisible;
}

export {
  componentColor,
  componentVisibility,
  edgesColor,
  edgesVisibility,
  lineWidth,
  meshColor,
  opacity,
  pointSize,
  rgbFromUnit,
  visibility,
};
