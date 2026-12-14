import {
  type ModelComponentPointsStyle,
  useRemoteModelComponentPointsStyle,
} from "@ogw_internal/stores/data_style/remote/model/points/component";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

interface UseModelSurfacesPointsStyleReturn {
  modelSurfacePointsRemoteVisibility: ModelComponentPointsStyle["visibility"];
  modelSurfacePointsRemoteSize: ModelComponentPointsStyle["size"];
  modelSurfacePointsRemoteColor: ModelComponentPointsStyle["color"];
  modelSurfacePointsRemoteActiveColoring: ModelComponentPointsStyle["activeColoring"];
  modelSurfacePointsRemoteVertexAttributeName: ModelComponentPointsStyle["vertexAttributeName"];
  modelSurfacePointsRemoteVertexAttributeItem: ModelComponentPointsStyle["vertexAttributeItem"];
  modelSurfacePointsRemoteVertexAttributeRange: ModelComponentPointsStyle["vertexAttributeRange"];
  modelSurfacePointsRemoteVertexAttributeColorMap: ModelComponentPointsStyle["vertexAttributeColorMap"];
  modelSurfacePointsRemoteVertexAttributeNoDataColor: ModelComponentPointsStyle["vertexAttributeNoDataColor"];
  setModelSurfacesPointsRemoteVisibility: ModelComponentPointsStyle["setVisibility"];
  setModelSurfacesPointsRemoteSize: ModelComponentPointsStyle["setSize"];
  setModelSurfacesPointsRemoteColor: ModelComponentPointsStyle["setColor"];
  setModelSurfacesPointsRemoteActiveColoring: ModelComponentPointsStyle["setActiveColoring"];
  setModelSurfacesPointsRemoteVertexAttributeName: ModelComponentPointsStyle["setVertexAttributeName"];
  setModelSurfacesPointsRemoteVertexAttributeItem: ModelComponentPointsStyle["setVertexAttributeItem"];
  setModelSurfacesPointsRemoteVertexAttributeRange: ModelComponentPointsStyle["setVertexAttributeRange"];
  setModelSurfacesPointsRemoteVertexAttributeColorMap: ModelComponentPointsStyle["setVertexAttributeColorMap"];
  setModelSurfacesPointsRemoteVertexAttributeNoDataColor: ModelComponentPointsStyle["setVertexAttributeNoDataColor"];
  applyModelSurfacesPointsRemoteStyle: ModelComponentPointsStyle["applyPointsStyle"];
}

export function useRemoteModelSurfacesPointsStyle(
  viewerId: ViewerId,
): UseModelSurfacesPointsStyleReturn {
  const points = useRemoteModelComponentPointsStyle(viewerId, "Surface");
  return {
    modelSurfacePointsRemoteVisibility: points.visibility,
    modelSurfacePointsRemoteSize: points.size,
    modelSurfacePointsRemoteColor: points.color,
    modelSurfacePointsRemoteActiveColoring: points.activeColoring,
    modelSurfacePointsRemoteVertexAttributeName: points.vertexAttributeName,
    modelSurfacePointsRemoteVertexAttributeItem: points.vertexAttributeItem,
    modelSurfacePointsRemoteVertexAttributeRange: points.vertexAttributeRange,
    modelSurfacePointsRemoteVertexAttributeColorMap: points.vertexAttributeColorMap,
    modelSurfacePointsRemoteVertexAttributeNoDataColor: points.vertexAttributeNoDataColor,
    setModelSurfacesPointsRemoteVisibility: points.setVisibility,
    setModelSurfacesPointsRemoteSize: points.setSize,
    setModelSurfacesPointsRemoteColor: points.setColor,
    setModelSurfacesPointsRemoteActiveColoring: points.setActiveColoring,
    setModelSurfacesPointsRemoteVertexAttributeName: points.setVertexAttributeName,
    setModelSurfacesPointsRemoteVertexAttributeItem: points.setVertexAttributeItem,
    setModelSurfacesPointsRemoteVertexAttributeRange: points.setVertexAttributeRange,
    setModelSurfacesPointsRemoteVertexAttributeColorMap: points.setVertexAttributeColorMap,
    setModelSurfacesPointsRemoteVertexAttributeNoDataColor: points.setVertexAttributeNoDataColor,
    applyModelSurfacesPointsRemoteStyle: points.applyPointsStyle,
  };
}
