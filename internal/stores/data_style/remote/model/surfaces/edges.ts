import {
  type ModelComponentEdgesStyle,
  useRemoteModelComponentEdgesStyle,
} from "@ogw_internal/stores/data_style/remote/model/edges/component";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

interface UseModelSurfacesEdgesStyleReturn {
  modelSurfaceEdgesRemoteVisibility: ModelComponentEdgesStyle["visibility"];
  modelSurfaceEdgesRemoteWidth: ModelComponentEdgesStyle["width"];
  modelSurfaceEdgesRemoteColor: ModelComponentEdgesStyle["color"];
  modelSurfaceEdgesRemoteActiveColoring: ModelComponentEdgesStyle["activeColoring"];
  modelSurfaceEdgesRemoteVertexAttributeName: ModelComponentEdgesStyle["vertexAttributeName"];
  modelSurfaceEdgesRemoteVertexAttributeItem: ModelComponentEdgesStyle["vertexAttributeItem"];
  modelSurfaceEdgesRemoteVertexAttributeRange: ModelComponentEdgesStyle["vertexAttributeRange"];
  modelSurfaceEdgesRemoteVertexAttributeColorMap: ModelComponentEdgesStyle["vertexAttributeColorMap"];
  modelSurfaceEdgesRemoteVertexAttributeNoDataColor: ModelComponentEdgesStyle["vertexAttributeNoDataColor"];
  setModelSurfacesEdgesRemoteVisibility: ModelComponentEdgesStyle["setVisibility"];
  setModelSurfacesEdgesRemoteWidth: ModelComponentEdgesStyle["setWidth"];
  setModelSurfacesEdgesRemoteColor: ModelComponentEdgesStyle["setColor"];
  setModelSurfacesEdgesRemoteActiveColoring: ModelComponentEdgesStyle["setActiveColoring"];
  setModelSurfacesEdgesRemoteVertexAttributeName: ModelComponentEdgesStyle["setVertexAttributeName"];
  setModelSurfacesEdgesRemoteVertexAttributeItem: ModelComponentEdgesStyle["setVertexAttributeItem"];
  setModelSurfacesEdgesRemoteVertexAttributeRange: ModelComponentEdgesStyle["setVertexAttributeRange"];
  setModelSurfacesEdgesRemoteVertexAttributeColorMap: ModelComponentEdgesStyle["setVertexAttributeColorMap"];
  setModelSurfacesEdgesRemoteVertexAttributeNoDataColor: ModelComponentEdgesStyle["setVertexAttributeNoDataColor"];
  applyModelSurfacesEdgesRemoteStyle: ModelComponentEdgesStyle["applyEdgesStyle"];
}

export function useRemoteModelSurfacesEdgesStyle(
  viewerId: ViewerId,
): UseModelSurfacesEdgesStyleReturn {
  const edges = useRemoteModelComponentEdgesStyle(viewerId, "Surface");
  return {
    modelSurfaceEdgesRemoteVisibility: edges.visibility,
    modelSurfaceEdgesRemoteWidth: edges.width,
    modelSurfaceEdgesRemoteColor: edges.color,
    modelSurfaceEdgesRemoteActiveColoring: edges.activeColoring,
    modelSurfaceEdgesRemoteVertexAttributeName: edges.vertexAttributeName,
    modelSurfaceEdgesRemoteVertexAttributeItem: edges.vertexAttributeItem,
    modelSurfaceEdgesRemoteVertexAttributeRange: edges.vertexAttributeRange,
    modelSurfaceEdgesRemoteVertexAttributeColorMap: edges.vertexAttributeColorMap,
    modelSurfaceEdgesRemoteVertexAttributeNoDataColor: edges.vertexAttributeNoDataColor,
    setModelSurfacesEdgesRemoteVisibility: edges.setVisibility,
    setModelSurfacesEdgesRemoteWidth: edges.setWidth,
    setModelSurfacesEdgesRemoteColor: edges.setColor,
    setModelSurfacesEdgesRemoteActiveColoring: edges.setActiveColoring,
    setModelSurfacesEdgesRemoteVertexAttributeName: edges.setVertexAttributeName,
    setModelSurfacesEdgesRemoteVertexAttributeItem: edges.setVertexAttributeItem,
    setModelSurfacesEdgesRemoteVertexAttributeRange: edges.setVertexAttributeRange,
    setModelSurfacesEdgesRemoteVertexAttributeColorMap: edges.setVertexAttributeColorMap,
    setModelSurfacesEdgesRemoteVertexAttributeNoDataColor: edges.setVertexAttributeNoDataColor,
    applyModelSurfacesEdgesRemoteStyle: edges.applyEdgesStyle,
  };
}
