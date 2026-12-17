import {
  type ModelComponentEdgesStyle,
  useRemoteModelComponentEdgesStyle,
} from "@ogw_internal/stores/data_style/remote/model/edges/component";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

interface UseModelBlocksEdgesStyleReturn {
  modelBlockEdgesRemoteVisibility: ModelComponentEdgesStyle["visibility"];
  modelBlockEdgesRemoteWidth: ModelComponentEdgesStyle["width"];
  modelBlockEdgesRemoteColor: ModelComponentEdgesStyle["color"];
  modelBlockEdgesRemoteActiveColoring: ModelComponentEdgesStyle["activeColoring"];
  modelBlockEdgesRemoteVertexAttributeName: ModelComponentEdgesStyle["vertexAttributeName"];
  modelBlockEdgesRemoteVertexAttributeItem: ModelComponentEdgesStyle["vertexAttributeItem"];
  modelBlockEdgesRemoteVertexAttributeRange: ModelComponentEdgesStyle["vertexAttributeRange"];
  modelBlockEdgesRemoteVertexAttributeColorMap: ModelComponentEdgesStyle["vertexAttributeColorMap"];
  modelBlockEdgesRemoteVertexAttributeNoDataColor: ModelComponentEdgesStyle["vertexAttributeNoDataColor"];
  setModelBlocksEdgesRemoteVisibility: ModelComponentEdgesStyle["setVisibility"];
  setModelBlocksEdgesRemoteWidth: ModelComponentEdgesStyle["setWidth"];
  setModelBlocksEdgesRemoteColor: ModelComponentEdgesStyle["setColor"];
  setModelBlocksEdgesRemoteActiveColoring: ModelComponentEdgesStyle["setActiveColoring"];
  setModelBlocksEdgesRemoteVertexAttributeName: ModelComponentEdgesStyle["setVertexAttributeName"];
  setModelBlocksEdgesRemoteVertexAttributeItem: ModelComponentEdgesStyle["setVertexAttributeItem"];
  setModelBlocksEdgesRemoteVertexAttributeRange: ModelComponentEdgesStyle["setVertexAttributeRange"];
  setModelBlocksEdgesRemoteVertexAttributeColorMap: ModelComponentEdgesStyle["setVertexAttributeColorMap"];
  setModelBlocksEdgesRemoteVertexAttributeNoDataColor: ModelComponentEdgesStyle["setVertexAttributeNoDataColor"];
  applyModelBlocksEdgesRemoteStyle: ModelComponentEdgesStyle["applyEdgesStyle"];
}

export function useRemoteModelBlocksEdgesStyle(viewerId: ViewerId): UseModelBlocksEdgesStyleReturn {
  const edges = useRemoteModelComponentEdgesStyle(viewerId, "Block");
  return {
    modelBlockEdgesRemoteVisibility: edges.visibility,
    modelBlockEdgesRemoteWidth: edges.width,
    modelBlockEdgesRemoteColor: edges.color,
    modelBlockEdgesRemoteActiveColoring: edges.activeColoring,
    modelBlockEdgesRemoteVertexAttributeName: edges.vertexAttributeName,
    modelBlockEdgesRemoteVertexAttributeItem: edges.vertexAttributeItem,
    modelBlockEdgesRemoteVertexAttributeRange: edges.vertexAttributeRange,
    modelBlockEdgesRemoteVertexAttributeColorMap: edges.vertexAttributeColorMap,
    modelBlockEdgesRemoteVertexAttributeNoDataColor: edges.vertexAttributeNoDataColor,
    setModelBlocksEdgesRemoteVisibility: edges.setVisibility,
    setModelBlocksEdgesRemoteWidth: edges.setWidth,
    setModelBlocksEdgesRemoteColor: edges.setColor,
    setModelBlocksEdgesRemoteActiveColoring: edges.setActiveColoring,
    setModelBlocksEdgesRemoteVertexAttributeName: edges.setVertexAttributeName,
    setModelBlocksEdgesRemoteVertexAttributeItem: edges.setVertexAttributeItem,
    setModelBlocksEdgesRemoteVertexAttributeRange: edges.setVertexAttributeRange,
    setModelBlocksEdgesRemoteVertexAttributeColorMap: edges.setVertexAttributeColorMap,
    setModelBlocksEdgesRemoteVertexAttributeNoDataColor: edges.setVertexAttributeNoDataColor,
    applyModelBlocksEdgesRemoteStyle: edges.applyEdgesStyle,
  };
}
