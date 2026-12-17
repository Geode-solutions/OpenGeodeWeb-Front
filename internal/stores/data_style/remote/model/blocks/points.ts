import {
  type ModelComponentPointsStyle,
  useRemoteModelComponentPointsStyle,
} from "@ogw_internal/stores/data_style/remote/model/points/component";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

interface UseModelBlocksPointsStyleReturn {
  modelBlockPointsRemoteVisibility: ModelComponentPointsStyle["visibility"];
  modelBlockPointsRemoteSize: ModelComponentPointsStyle["size"];
  modelBlockPointsRemoteColor: ModelComponentPointsStyle["color"];
  modelBlockPointsRemoteActiveColoring: ModelComponentPointsStyle["activeColoring"];
  modelBlockPointsRemoteVertexAttributeName: ModelComponentPointsStyle["vertexAttributeName"];
  modelBlockPointsRemoteVertexAttributeItem: ModelComponentPointsStyle["vertexAttributeItem"];
  modelBlockPointsRemoteVertexAttributeRange: ModelComponentPointsStyle["vertexAttributeRange"];
  modelBlockPointsRemoteVertexAttributeColorMap: ModelComponentPointsStyle["vertexAttributeColorMap"];
  modelBlockPointsRemoteVertexAttributeNoDataColor: ModelComponentPointsStyle["vertexAttributeNoDataColor"];
  setModelBlocksPointsRemoteVisibility: ModelComponentPointsStyle["setVisibility"];
  setModelBlocksPointsRemoteSize: ModelComponentPointsStyle["setSize"];
  setModelBlocksPointsRemoteColor: ModelComponentPointsStyle["setColor"];
  setModelBlocksPointsRemoteActiveColoring: ModelComponentPointsStyle["setActiveColoring"];
  setModelBlocksPointsRemoteVertexAttributeName: ModelComponentPointsStyle["setVertexAttributeName"];
  setModelBlocksPointsRemoteVertexAttributeItem: ModelComponentPointsStyle["setVertexAttributeItem"];
  setModelBlocksPointsRemoteVertexAttributeRange: ModelComponentPointsStyle["setVertexAttributeRange"];
  setModelBlocksPointsRemoteVertexAttributeColorMap: ModelComponentPointsStyle["setVertexAttributeColorMap"];
  setModelBlocksPointsRemoteVertexAttributeNoDataColor: ModelComponentPointsStyle["setVertexAttributeNoDataColor"];
  applyModelBlocksPointsRemoteStyle: ModelComponentPointsStyle["applyPointsStyle"];
}

export function useRemoteModelBlocksPointsStyle(
  viewerId: ViewerId,
): UseModelBlocksPointsStyleReturn {
  const points = useRemoteModelComponentPointsStyle(viewerId, "Block");
  return {
    modelBlockPointsRemoteVisibility: points.visibility,
    modelBlockPointsRemoteSize: points.size,
    modelBlockPointsRemoteColor: points.color,
    modelBlockPointsRemoteActiveColoring: points.activeColoring,
    modelBlockPointsRemoteVertexAttributeName: points.vertexAttributeName,
    modelBlockPointsRemoteVertexAttributeItem: points.vertexAttributeItem,
    modelBlockPointsRemoteVertexAttributeRange: points.vertexAttributeRange,
    modelBlockPointsRemoteVertexAttributeColorMap: points.vertexAttributeColorMap,
    modelBlockPointsRemoteVertexAttributeNoDataColor: points.vertexAttributeNoDataColor,
    setModelBlocksPointsRemoteVisibility: points.setVisibility,
    setModelBlocksPointsRemoteSize: points.setSize,
    setModelBlocksPointsRemoteColor: points.setColor,
    setModelBlocksPointsRemoteActiveColoring: points.setActiveColoring,
    setModelBlocksPointsRemoteVertexAttributeName: points.setVertexAttributeName,
    setModelBlocksPointsRemoteVertexAttributeItem: points.setVertexAttributeItem,
    setModelBlocksPointsRemoteVertexAttributeRange: points.setVertexAttributeRange,
    setModelBlocksPointsRemoteVertexAttributeColorMap: points.setVertexAttributeColorMap,
    setModelBlocksPointsRemoteVertexAttributeNoDataColor: points.setVertexAttributeNoDataColor,
    applyModelBlocksPointsRemoteStyle: points.applyPointsStyle,
  };
}
