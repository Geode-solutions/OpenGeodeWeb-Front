import {
  type ComponentAttribute,
  useComponentAttribute,
} from "@ogw_internal/stores/data_style/model/component_attribute";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useModelCornersCommonStyle } from "./common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

interface UseModelCornersVertexAttributeReturn {
  modelCornersVertexAttributeName: ComponentAttribute["name"];
  modelCornersVertexAttributeTimeStep: ComponentAttribute["timeStep"];
  setModelCornersVertexAttributeTimeStep: ComponentAttribute["setTimeStep"];
  modelCornersVertexAttributeItem: ComponentAttribute["item"];
  modelCornersVertexAttributeRange: ComponentAttribute["range"];
  modelCornersVertexAttributeColorMap: ComponentAttribute["colorMap"];
  modelCornersVertexAttributeStoredConfig: ComponentAttribute["storedConfig"];
  setModelCornersVertexAttribute: ComponentAttribute["setAttribute"];
  setModelCornersVertexAttributeName: ComponentAttribute["setName"];
  setModelCornersVertexAttributeItem: ComponentAttribute["setItem"];
  setModelCornersVertexAttributeRange: ComponentAttribute["setRange"];
  setModelCornersVertexAttributeColorMap: ComponentAttribute["setColorMap"];
  modelCornersVertexAttributeNoDataColor: ComponentAttribute["noDataColor"];
  setModelCornersVertexAttributeNoDataColor: ComponentAttribute["setNoDataColor"];
}

// The coloring of the corners by an attribute of their vertexs
function useModelCornersVertexAttribute(viewerId: ViewerId): UseModelCornersVertexAttributeReturn {
  const dataStore = useDataStore();
  const modelCornersCommonStyle = useModelCornersCommonStyle(viewerId);
  const attribute = useComponentAttribute({
    viewerId,
    schema: viewer_schemas.opengeodeweb_viewer.model.corners.attribute.vertex.attribute,
    element: "vertex",
    coloring: modelCornersCommonStyle.modelCornerColoring,
    mutateColoring: modelCornersCommonStyle.mutateModelCornersColoring,
    mutateTypeColoring: modelCornersCommonStyle.mutateModelCornersTypeColoring,
    typeComponentIds: dataStore.getCornersGeodeIds,
  });
  return {
    modelCornersVertexAttributeName: attribute.name,
    modelCornersVertexAttributeTimeStep: attribute.timeStep,
    setModelCornersVertexAttributeTimeStep: attribute.setTimeStep,
    modelCornersVertexAttributeItem: attribute.item,
    modelCornersVertexAttributeRange: attribute.range,
    modelCornersVertexAttributeColorMap: attribute.colorMap,
    modelCornersVertexAttributeStoredConfig: attribute.storedConfig,
    setModelCornersVertexAttribute: attribute.setAttribute,
    setModelCornersVertexAttributeName: attribute.setName,
    setModelCornersVertexAttributeItem: attribute.setItem,
    setModelCornersVertexAttributeRange: attribute.setRange,
    setModelCornersVertexAttributeColorMap: attribute.setColorMap,
    modelCornersVertexAttributeNoDataColor: attribute.noDataColor,
    setModelCornersVertexAttributeNoDataColor: attribute.setNoDataColor,
  };
}

export { useModelCornersVertexAttribute };
