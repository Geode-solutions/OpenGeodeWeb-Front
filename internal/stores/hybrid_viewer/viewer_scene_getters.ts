import type {
  ColorRGB,
  EdgeWidth,
  Opacity,
  PointSize,
  Visibility,
} from "@geode/opengeodeweb-viewer/schema_types";
import {
  componentColor,
  componentVisibility,
  edgesColor,
  edgesVisibility,
  lineWidth,
  meshColor,
  opacity,
  pointSize,
  visibility,
} from "./scene_style_getters";
import { pointsColor, pointsOpacity, pointsVisibility } from "./scene_overlay_getters";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { PartId } from "./vtk_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

// The styles the light view of one viewer draws, read back from its actors
interface ViewerSceneGetters {
  meshColor: (meshId: DataId) => ColorRGB | undefined;
  edgesColor: (dataId: DataId) => ColorRGB | undefined;
  visibility: (dataId: DataId) => Visibility | undefined;
  opacity: (dataId: DataId) => Opacity | undefined;
  pointSize: (dataId: DataId) => PointSize | undefined;
  lineWidth: (dataId: DataId) => EdgeWidth | undefined;
  edgesVisibility: (dataId: DataId) => Visibility | undefined;
  componentColor: (modelId: DataId, componentId: PartId) => ColorRGB | undefined;
  componentVisibility: (modelId: DataId, componentId: PartId) => Visibility | undefined;
  pointsVisibility: (meshId: DataId) => Visibility | undefined;
  pointsColor: (meshId: DataId) => ColorRGB | undefined;
  pointsOpacity: (meshId: DataId) => Opacity | undefined;
}

function viewerSceneGetters(viewerId: ViewerId): ViewerSceneGetters {
  return {
    meshColor: (meshId) => meshColor(viewerId, meshId),
    edgesColor: (dataId) => edgesColor(viewerId, dataId),
    visibility: (dataId) => visibility(viewerId, dataId),
    opacity: (dataId) => opacity(viewerId, dataId),
    pointSize: (dataId) => pointSize(viewerId, dataId),
    lineWidth: (dataId) => lineWidth(viewerId, dataId),
    edgesVisibility: (dataId) => edgesVisibility(viewerId, dataId),
    componentColor: (modelId, componentId) => componentColor(viewerId, modelId, componentId),
    componentVisibility: (modelId, componentId) =>
      componentVisibility(viewerId, modelId, componentId),
    pointsVisibility: (meshId) => pointsVisibility(viewerId, meshId),
    pointsColor: (meshId) => pointsColor(viewerId, meshId),
    pointsOpacity: (meshId) => pointsOpacity(viewerId, meshId),
  };
}

export { viewerSceneGetters };
export type { ViewerSceneGetters };
