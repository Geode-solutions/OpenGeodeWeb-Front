import {
  type ModelComponentPointsStyle,
  useRemoteModelComponentPointsStyle,
} from "@ogw_internal/stores/data_style/remote/model/points/component";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

interface UseModelLinesPointsStyleReturn {
  modelLinePointsRemoteVisibility: ModelComponentPointsStyle["visibility"];
  modelLinePointsRemoteSize: ModelComponentPointsStyle["size"];
  modelLinePointsRemoteColor: ModelComponentPointsStyle["color"];
  modelLinePointsRemoteActiveColoring: ModelComponentPointsStyle["activeColoring"];
  modelLinePointsRemoteVertexAttributeName: ModelComponentPointsStyle["vertexAttributeName"];
  modelLinePointsRemoteVertexAttributeItem: ModelComponentPointsStyle["vertexAttributeItem"];
  modelLinePointsRemoteVertexAttributeRange: ModelComponentPointsStyle["vertexAttributeRange"];
  modelLinePointsRemoteVertexAttributeColorMap: ModelComponentPointsStyle["vertexAttributeColorMap"];
  modelLinePointsRemoteVertexAttributeNoDataColor: ModelComponentPointsStyle["vertexAttributeNoDataColor"];
  setModelLinesPointsRemoteVisibility: ModelComponentPointsStyle["setVisibility"];
  setModelLinesPointsRemoteSize: ModelComponentPointsStyle["setSize"];
  setModelLinesPointsRemoteColor: ModelComponentPointsStyle["setColor"];
  setModelLinesPointsRemoteActiveColoring: ModelComponentPointsStyle["setActiveColoring"];
  setModelLinesPointsRemoteVertexAttributeName: ModelComponentPointsStyle["setVertexAttributeName"];
  setModelLinesPointsRemoteVertexAttributeItem: ModelComponentPointsStyle["setVertexAttributeItem"];
  setModelLinesPointsRemoteVertexAttributeRange: ModelComponentPointsStyle["setVertexAttributeRange"];
  setModelLinesPointsRemoteVertexAttributeColorMap: ModelComponentPointsStyle["setVertexAttributeColorMap"];
  setModelLinesPointsRemoteVertexAttributeNoDataColor: ModelComponentPointsStyle["setVertexAttributeNoDataColor"];
  applyModelLinesPointsRemoteStyle: ModelComponentPointsStyle["applyPointsStyle"];
}

export function useRemoteModelLinesPointsStyle(viewerId: ViewerId): UseModelLinesPointsStyleReturn {
  const points = useRemoteModelComponentPointsStyle(viewerId, "Line");
  return {
    modelLinePointsRemoteVisibility: points.visibility,
    modelLinePointsRemoteSize: points.size,
    modelLinePointsRemoteColor: points.color,
    modelLinePointsRemoteActiveColoring: points.activeColoring,
    modelLinePointsRemoteVertexAttributeName: points.vertexAttributeName,
    modelLinePointsRemoteVertexAttributeItem: points.vertexAttributeItem,
    modelLinePointsRemoteVertexAttributeRange: points.vertexAttributeRange,
    modelLinePointsRemoteVertexAttributeColorMap: points.vertexAttributeColorMap,
    modelLinePointsRemoteVertexAttributeNoDataColor: points.vertexAttributeNoDataColor,
    setModelLinesPointsRemoteVisibility: points.setVisibility,
    setModelLinesPointsRemoteSize: points.setSize,
    setModelLinesPointsRemoteColor: points.setColor,
    setModelLinesPointsRemoteActiveColoring: points.setActiveColoring,
    setModelLinesPointsRemoteVertexAttributeName: points.setVertexAttributeName,
    setModelLinesPointsRemoteVertexAttributeItem: points.setVertexAttributeItem,
    setModelLinesPointsRemoteVertexAttributeRange: points.setVertexAttributeRange,
    setModelLinesPointsRemoteVertexAttributeColorMap: points.setVertexAttributeColorMap,
    setModelLinesPointsRemoteVertexAttributeNoDataColor: points.setVertexAttributeNoDataColor,
    applyModelLinesPointsRemoteStyle: points.applyPointsStyle,
  };
}
