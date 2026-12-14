import {
  type ComponentAttribute,
  useRemoteComponentAttribute,
} from "@ogw_internal/stores/data_style/remote/model/component_attribute";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useRemoteModelSurfacesCommonStyle } from "./common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

interface UseModelSurfacesVertexAttributeReturn {
  modelSurfacesRemoteVertexAttributeName: ComponentAttribute["name"];
  modelSurfacesRemoteVertexAttributeTimeStep: ComponentAttribute["timeStep"];
  setModelSurfacesRemoteVertexAttributeTimeStep: ComponentAttribute["setTimeStep"];
  modelSurfacesRemoteVertexAttributeItem: ComponentAttribute["item"];
  modelSurfacesRemoteVertexAttributeRange: ComponentAttribute["range"];
  modelSurfacesRemoteVertexAttributeColorMap: ComponentAttribute["colorMap"];
  modelSurfacesRemoteVertexAttributeStoredConfig: ComponentAttribute["storedConfig"];
  setModelSurfacesRemoteVertexAttribute: ComponentAttribute["setAttribute"];
  setModelSurfacesRemoteVertexAttributeName: ComponentAttribute["setName"];
  setModelSurfacesRemoteVertexAttributeItem: ComponentAttribute["setItem"];
  setModelSurfacesRemoteVertexAttributeRange: ComponentAttribute["setRange"];
  setModelSurfacesRemoteVertexAttributeColorMap: ComponentAttribute["setColorMap"];
  modelSurfacesRemoteVertexAttributeNoDataColor: ComponentAttribute["noDataColor"];
  setModelSurfacesRemoteVertexAttributeNoDataColor: ComponentAttribute["setNoDataColor"];
}

// The coloring of the surfaces by an attribute of their vertexs
function useRemoteModelSurfacesVertexAttribute(
  viewerId: ViewerId,
): UseModelSurfacesVertexAttributeReturn {
  const dataStore = useDataStore();
  const modelSurfacesCommonStyle = useRemoteModelSurfacesCommonStyle(viewerId);
  const attribute = useRemoteComponentAttribute({
    viewerId,
    schema: viewer_schemas.opengeodeweb_viewer.model.surfaces.attribute.vertex.attribute,
    element: "vertex",
    coloring: modelSurfacesCommonStyle.modelSurfaceRemoteColoring,
    mutateColoring: modelSurfacesCommonStyle.mutateModelSurfacesRemoteColoring,
    mutateTypeColoring: modelSurfacesCommonStyle.mutateModelSurfacesRemoteTypeColoring,
    typeComponentIds: dataStore.getSurfacesGeodeIds,
  });
  return {
    modelSurfacesRemoteVertexAttributeName: attribute.name,
    modelSurfacesRemoteVertexAttributeTimeStep: attribute.timeStep,
    setModelSurfacesRemoteVertexAttributeTimeStep: attribute.setTimeStep,
    modelSurfacesRemoteVertexAttributeItem: attribute.item,
    modelSurfacesRemoteVertexAttributeRange: attribute.range,
    modelSurfacesRemoteVertexAttributeColorMap: attribute.colorMap,
    modelSurfacesRemoteVertexAttributeStoredConfig: attribute.storedConfig,
    setModelSurfacesRemoteVertexAttribute: attribute.setAttribute,
    setModelSurfacesRemoteVertexAttributeName: attribute.setName,
    setModelSurfacesRemoteVertexAttributeItem: attribute.setItem,
    setModelSurfacesRemoteVertexAttributeRange: attribute.setRange,
    setModelSurfacesRemoteVertexAttributeColorMap: attribute.setColorMap,
    modelSurfacesRemoteVertexAttributeNoDataColor: attribute.noDataColor,
    setModelSurfacesRemoteVertexAttributeNoDataColor: attribute.setNoDataColor,
  };
}

export { useRemoteModelSurfacesVertexAttribute };
