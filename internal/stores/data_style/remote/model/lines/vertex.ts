import {
  type ComponentAttribute,
  useRemoteComponentAttribute,
} from "@ogw_internal/stores/data_style/remote/model/component_attribute";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useRemoteModelLinesCommonStyle } from "./common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

interface UseModelLinesVertexAttributeReturn {
  modelLinesRemoteVertexAttributeName: ComponentAttribute["name"];
  modelLinesRemoteVertexAttributeTimeStep: ComponentAttribute["timeStep"];
  setModelLinesRemoteVertexAttributeTimeStep: ComponentAttribute["setTimeStep"];
  modelLinesRemoteVertexAttributeItem: ComponentAttribute["item"];
  modelLinesRemoteVertexAttributeRange: ComponentAttribute["range"];
  modelLinesRemoteVertexAttributeColorMap: ComponentAttribute["colorMap"];
  modelLinesRemoteVertexAttributeStoredConfig: ComponentAttribute["storedConfig"];
  setModelLinesRemoteVertexAttribute: ComponentAttribute["setAttribute"];
  setModelLinesRemoteVertexAttributeName: ComponentAttribute["setName"];
  setModelLinesRemoteVertexAttributeItem: ComponentAttribute["setItem"];
  setModelLinesRemoteVertexAttributeRange: ComponentAttribute["setRange"];
  setModelLinesRemoteVertexAttributeColorMap: ComponentAttribute["setColorMap"];
  modelLinesRemoteVertexAttributeNoDataColor: ComponentAttribute["noDataColor"];
  setModelLinesRemoteVertexAttributeNoDataColor: ComponentAttribute["setNoDataColor"];
}

// The coloring of the lines by an attribute of their vertexs
function useRemoteModelLinesVertexAttribute(
  viewerId: ViewerId,
): UseModelLinesVertexAttributeReturn {
  const dataStore = useDataStore();
  const modelLinesCommonStyle = useRemoteModelLinesCommonStyle(viewerId);
  const attribute = useRemoteComponentAttribute({
    viewerId,
    schema: viewer_schemas.opengeodeweb_viewer.model.lines.attribute.vertex.attribute,
    element: "vertex",
    coloring: modelLinesCommonStyle.modelLineRemoteColoring,
    mutateColoring: modelLinesCommonStyle.mutateModelLinesRemoteColoring,
    mutateTypeColoring: modelLinesCommonStyle.mutateModelLinesRemoteTypeColoring,
    typeComponentIds: dataStore.getLinesGeodeIds,
  });
  return {
    modelLinesRemoteVertexAttributeName: attribute.name,
    modelLinesRemoteVertexAttributeTimeStep: attribute.timeStep,
    setModelLinesRemoteVertexAttributeTimeStep: attribute.setTimeStep,
    modelLinesRemoteVertexAttributeItem: attribute.item,
    modelLinesRemoteVertexAttributeRange: attribute.range,
    modelLinesRemoteVertexAttributeColorMap: attribute.colorMap,
    modelLinesRemoteVertexAttributeStoredConfig: attribute.storedConfig,
    setModelLinesRemoteVertexAttribute: attribute.setAttribute,
    setModelLinesRemoteVertexAttributeName: attribute.setName,
    setModelLinesRemoteVertexAttributeItem: attribute.setItem,
    setModelLinesRemoteVertexAttributeRange: attribute.setRange,
    setModelLinesRemoteVertexAttributeColorMap: attribute.setColorMap,
    modelLinesRemoteVertexAttributeNoDataColor: attribute.noDataColor,
    setModelLinesRemoteVertexAttributeNoDataColor: attribute.setNoDataColor,
  };
}

export { useRemoteModelLinesVertexAttribute };
