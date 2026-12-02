import {
  type ComponentAttribute,
  useComponentAttribute,
} from "@ogw_internal/stores/data_style/model/component_attribute";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useModelSurfacesCommonStyle } from "./common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

interface UseModelSurfacesVertexAttributeReturn {
  modelSurfacesVertexAttributeName: ComponentAttribute["name"];
  modelSurfacesVertexAttributeTimeStep: ComponentAttribute["timeStep"];
  setModelSurfacesVertexAttributeTimeStep: ComponentAttribute["setTimeStep"];
  modelSurfacesVertexAttributeItem: ComponentAttribute["item"];
  modelSurfacesVertexAttributeRange: ComponentAttribute["range"];
  modelSurfacesVertexAttributeColorMap: ComponentAttribute["colorMap"];
  modelSurfacesVertexAttributeStoredConfig: ComponentAttribute["storedConfig"];
  setModelSurfacesVertexAttribute: ComponentAttribute["setAttribute"];
  setModelSurfacesVertexAttributeName: ComponentAttribute["setName"];
  setModelSurfacesVertexAttributeItem: ComponentAttribute["setItem"];
  setModelSurfacesVertexAttributeRange: ComponentAttribute["setRange"];
  setModelSurfacesVertexAttributeColorMap: ComponentAttribute["setColorMap"];
  modelSurfacesVertexAttributeNoDataColor: ComponentAttribute["noDataColor"];
  setModelSurfacesVertexAttributeNoDataColor: ComponentAttribute["setNoDataColor"];
}

// The coloring of the surfaces by an attribute of their vertexs
function useModelSurfacesVertexAttribute(
  viewerId: ViewerId,
): UseModelSurfacesVertexAttributeReturn {
  const dataStore = useDataStore();
  const modelSurfacesCommonStyle = useModelSurfacesCommonStyle(viewerId);
  const attribute = useComponentAttribute({
    viewerId,
    schema: viewer_schemas.opengeodeweb_viewer.model.surfaces.attribute.vertex.attribute,
    element: "vertex",
    coloring: modelSurfacesCommonStyle.modelSurfaceColoring,
    mutateColoring: modelSurfacesCommonStyle.mutateModelSurfacesColoring,
    mutateTypeColoring: modelSurfacesCommonStyle.mutateModelSurfacesTypeColoring,
    typeComponentIds: dataStore.getSurfacesGeodeIds,
  });
  return {
    modelSurfacesVertexAttributeName: attribute.name,
    modelSurfacesVertexAttributeTimeStep: attribute.timeStep,
    setModelSurfacesVertexAttributeTimeStep: attribute.setTimeStep,
    modelSurfacesVertexAttributeItem: attribute.item,
    modelSurfacesVertexAttributeRange: attribute.range,
    modelSurfacesVertexAttributeColorMap: attribute.colorMap,
    modelSurfacesVertexAttributeStoredConfig: attribute.storedConfig,
    setModelSurfacesVertexAttribute: attribute.setAttribute,
    setModelSurfacesVertexAttributeName: attribute.setName,
    setModelSurfacesVertexAttributeItem: attribute.setItem,
    setModelSurfacesVertexAttributeRange: attribute.setRange,
    setModelSurfacesVertexAttributeColorMap: attribute.setColorMap,
    modelSurfacesVertexAttributeNoDataColor: attribute.noDataColor,
    setModelSurfacesVertexAttributeNoDataColor: attribute.setNoDataColor,
  };
}

export { useModelSurfacesVertexAttribute };
