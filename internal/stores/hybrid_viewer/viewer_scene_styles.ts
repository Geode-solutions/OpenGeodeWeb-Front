import type {
  ColorRGBA,
  EdgeWidth,
  Opacity,
  PointSize,
  Visibility,
} from "@geode/opengeodeweb-viewer/schema_types";
import {
  restyleItem,
  restyleItems,
  setComponentsColors,
  setEdgesColor,
  setLineWidth,
  setMeshColor,
  setOpacity,
  setPointSize,
} from "./scene_styles";
import {
  setEdgesVisibility,
  setPointsColor,
  setPointsOpacity,
  setPointsVisibility,
} from "./scene_overlays";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { PartId } from "./vtk_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

// The styles the light view of one viewer applies to its actors
interface ViewerSceneStyles {
  restyleItem: (dataId: DataId) => void;
  restyleItems: () => void;
  setComponentsColors: (modelId: DataId, colors: Readonly<Record<PartId, ColorRGBA>>) => void;
  setMeshColor: (meshId: DataId, color: ColorRGBA) => void;
  setOpacity: (dataId: DataId, opacity: Opacity) => void;
  setPointSize: (dataId: DataId, size: PointSize) => void;
  setLineWidth: (dataId: DataId, width: EdgeWidth) => void;
  setEdgesColor: (dataId: DataId, color: ColorRGBA) => void;
  setPointsVisibility: (meshId: DataId, visibility: Visibility) => void;
  setPointsColor: (meshId: DataId, color: ColorRGBA) => void;
  setPointsOpacity: (meshId: DataId, opacity: Opacity) => void;
  setEdgesVisibility: (meshId: DataId, visibility: Visibility) => void;
}

function viewerSceneStyles(viewerId: ViewerId): ViewerSceneStyles {
  return {
    restyleItem: (dataId): void => {
      restyleItem(viewerId, dataId);
    },
    restyleItems: (): void => {
      restyleItems(viewerId);
    },
    setComponentsColors: (modelId, colors): void => {
      setComponentsColors(viewerId, modelId, colors);
    },
    setMeshColor: (meshId, color): void => {
      setMeshColor(viewerId, meshId, color);
    },
    setOpacity: (dataId, opacity): void => {
      setOpacity(viewerId, dataId, opacity);
    },
    setPointSize: (dataId, size): void => {
      setPointSize(viewerId, dataId, size);
    },
    setLineWidth: (dataId, width): void => {
      setLineWidth(viewerId, dataId, width);
    },
    setEdgesColor: (dataId, color): void => {
      setEdgesColor(viewerId, dataId, color);
    },
    setPointsVisibility: (meshId, visibility): void => {
      setPointsVisibility(viewerId, meshId, visibility);
    },
    setPointsColor: (meshId, color): void => {
      setPointsColor(viewerId, meshId, color);
    },
    setPointsOpacity: (meshId, opacity): void => {
      setPointsOpacity(viewerId, meshId, opacity);
    },
    setEdgesVisibility: (meshId, visibility): void => {
      setEdgesVisibility(viewerId, meshId, visibility);
    },
  };
}

export { viewerSceneStyles };
export type { ViewerSceneStyles };
