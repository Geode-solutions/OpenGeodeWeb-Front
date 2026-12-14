import {
  type ComponentAttribute,
  useRemoteComponentAttribute,
} from "@ogw_internal/stores/data_style/remote/model/component_attribute";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useRemoteModelCornersCommonStyle } from "./common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

interface UseModelCornersVertexAttributeReturn {
  modelCornersRemoteVertexAttributeName: ComponentAttribute["name"];
  modelCornersRemoteVertexAttributeTimeStep: ComponentAttribute["timeStep"];
  setModelCornersRemoteVertexAttributeTimeStep: ComponentAttribute["setTimeStep"];
  modelCornersRemoteVertexAttributeItem: ComponentAttribute["item"];
  modelCornersRemoteVertexAttributeRange: ComponentAttribute["range"];
  modelCornersRemoteVertexAttributeColorMap: ComponentAttribute["colorMap"];
  modelCornersRemoteVertexAttributeStoredConfig: ComponentAttribute["storedConfig"];
  setModelCornersRemoteVertexAttribute: ComponentAttribute["setAttribute"];
  setModelCornersRemoteVertexAttributeName: ComponentAttribute["setName"];
  setModelCornersRemoteVertexAttributeItem: ComponentAttribute["setItem"];
  setModelCornersRemoteVertexAttributeRange: ComponentAttribute["setRange"];
  setModelCornersRemoteVertexAttributeColorMap: ComponentAttribute["setColorMap"];
  modelCornersRemoteVertexAttributeNoDataColor: ComponentAttribute["noDataColor"];
  setModelCornersRemoteVertexAttributeNoDataColor: ComponentAttribute["setNoDataColor"];
}

// The coloring of the corners by an attribute of their vertexs
function useRemoteModelCornersVertexAttribute(
  viewerId: ViewerId,
): UseModelCornersVertexAttributeReturn {
  const dataStore = useDataStore();
  const modelCornersCommonStyle = useRemoteModelCornersCommonStyle(viewerId);
  const attribute = useRemoteComponentAttribute({
    viewerId,
    schema: viewer_schemas.opengeodeweb_viewer.model.corners.attribute.vertex.attribute,
    element: "vertex",
    coloring: modelCornersCommonStyle.modelCornerRemoteColoring,
    mutateColoring: modelCornersCommonStyle.mutateModelCornersRemoteColoring,
    mutateTypeColoring: modelCornersCommonStyle.mutateModelCornersRemoteTypeColoring,
    typeComponentIds: dataStore.getCornersGeodeIds,
  });
  return {
    modelCornersRemoteVertexAttributeName: attribute.name,
    modelCornersRemoteVertexAttributeTimeStep: attribute.timeStep,
    setModelCornersRemoteVertexAttributeTimeStep: attribute.setTimeStep,
    modelCornersRemoteVertexAttributeItem: attribute.item,
    modelCornersRemoteVertexAttributeRange: attribute.range,
    modelCornersRemoteVertexAttributeColorMap: attribute.colorMap,
    modelCornersRemoteVertexAttributeStoredConfig: attribute.storedConfig,
    setModelCornersRemoteVertexAttribute: attribute.setAttribute,
    setModelCornersRemoteVertexAttributeName: attribute.setName,
    setModelCornersRemoteVertexAttributeItem: attribute.setItem,
    setModelCornersRemoteVertexAttributeRange: attribute.setRange,
    setModelCornersRemoteVertexAttributeColorMap: attribute.setColorMap,
    modelCornersRemoteVertexAttributeNoDataColor: attribute.noDataColor,
    setModelCornersRemoteVertexAttributeNoDataColor: attribute.setNoDataColor,
  };
}

export { useRemoteModelCornersVertexAttribute };
