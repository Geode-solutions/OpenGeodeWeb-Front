import type {
  ColorRGB,
  EdgeWidth,
  Opacity,
  PointSize,
  Visibility,
} from "@geode/opengeodeweb-viewer/schema_types";
import { fromUnitRgb, rgbOf } from "@ogw_front/utils/rgb";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { PartId } from "./vtk_types";
import { useHybridDb } from "./hybrid_db";

// The styles the light view draws, read back from its actors; data out of the light view has none

// The color of a mesh's cells: its whole light actor
function meshColor(meshId: DataId): ColorRGB | undefined {
  const color = useHybridDb()[meshId]?.parts[meshId]?.color;
  if (color === undefined) {
    return undefined;
  }
  return rgbOf(color);
}

// The color of the edges drawn over the light actor
function edgesColor(dataId: DataId): ColorRGB | undefined {
  const entry = useHybridDb()[dataId];
  return entry && fromUnitRgb(entry.actor.getProperty().getEdgeColor());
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

// The color of a model component, without its opacity
function componentColor(modelId: DataId, componentId: PartId): ColorRGB | undefined {
  const color = useHybridDb()[modelId]?.parts[componentId]?.color;
  if (color === undefined) {
    return undefined;
  }
  return rgbOf(color);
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
  visibility,
};
