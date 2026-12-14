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
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useHybridDb } from "./hybrid_db";

// The styles the light view draws, read back from its actors; data out of the light view has none

// The color of a mesh's cells: its whole light actor
function meshColor(viewerId: ViewerId, meshId: DataId): ColorRGB | undefined {
  const color = useHybridDb(viewerId)[meshId]?.parts[meshId]?.color;
  if (color === undefined) {
    return undefined;
  }
  return rgbOf(color);
}

// The color of the edges drawn over the light actor
function edgesColor(viewerId: ViewerId, dataId: DataId): ColorRGB | undefined {
  const entry = useHybridDb(viewerId)[dataId];
  return entry && fromUnitRgb(entry.actor.getProperty().getEdgeColor());
}

// The visibility set on the data, whatever its parts
function visibility(viewerId: ViewerId, dataId: DataId): Visibility | undefined {
  return useHybridDb(viewerId)[dataId]?.modelVisible;
}

function opacity(viewerId: ViewerId, dataId: DataId): Opacity | undefined {
  return useHybridDb(viewerId)[dataId]?.actor.getProperty().getOpacity();
}

function pointSize(viewerId: ViewerId, dataId: DataId): PointSize | undefined {
  return useHybridDb(viewerId)[dataId]?.actor.getProperty().getPointSize();
}

function lineWidth(viewerId: ViewerId, dataId: DataId): EdgeWidth | undefined {
  return useHybridDb(viewerId)[dataId]?.actor.getProperty().getLineWidth();
}

function edgesVisibility(viewerId: ViewerId, dataId: DataId): Visibility | undefined {
  return useHybridDb(viewerId)[dataId]?.actor.getProperty().getEdgeVisibility();
}

// The color of a model component, without its opacity
function componentColor(
  viewerId: ViewerId,
  modelId: DataId,
  componentId: PartId,
): ColorRGB | undefined {
  const color = useHybridDb(viewerId)[modelId]?.parts[componentId]?.color;
  if (color === undefined) {
    return undefined;
  }
  return rgbOf(color);
}

function componentVisibility(
  viewerId: ViewerId,
  modelId: DataId,
  componentId: PartId,
): Visibility | undefined {
  return useHybridDb(viewerId)[modelId]?.parts[componentId]?.componentVisible;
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
