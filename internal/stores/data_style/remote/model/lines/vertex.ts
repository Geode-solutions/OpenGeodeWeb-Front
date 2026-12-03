import {
  type ComponentAttribute,
  useComponentAttribute,
} from "@ogw_internal/stores/data_style/remote/model/component_attribute";
import { useDataStore } from "@ogw_front/stores/data";
import { useRemoteModelLinesCommonStyle } from "./common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

interface UseModelLinesVertexAttributeReturn {
  modelLinesVertexAttributeName: ComponentAttribute["name"];
  modelLinesVertexAttributeTimeStep: ComponentAttribute["timeStep"];
  setModelLinesVertexAttributeTimeStep: ComponentAttribute["setTimeStep"];
  modelLinesVertexAttributeItem: ComponentAttribute["item"];
  modelLinesVertexAttributeRange: ComponentAttribute["range"];
  modelLinesVertexAttributeColorMap: ComponentAttribute["colorMap"];
  modelLinesVertexAttributeStoredConfig: ComponentAttribute["storedConfig"];
  setModelLinesVertexAttribute: ComponentAttribute["setAttribute"];
  setModelLinesVertexAttributeName: ComponentAttribute["setName"];
  setModelLinesVertexAttributeItem: ComponentAttribute["setItem"];
  setModelLinesVertexAttributeRange: ComponentAttribute["setRange"];
  setModelLinesVertexAttributeColorMap: ComponentAttribute["setColorMap"];
  modelLinesVertexAttributeNoDataColor: ComponentAttribute["noDataColor"];
  setModelLinesVertexAttributeNoDataColor: ComponentAttribute["setNoDataColor"];
}

// The coloring of the lines by an attribute of their vertexs
function useModelLinesVertexAttribute(): UseModelLinesVertexAttributeReturn {
  const dataStore = useDataStore();
  const modelLinesCommonStyle = useRemoteModelLinesCommonStyle();
  const attribute = useComponentAttribute({
    schema: viewer_schemas.opengeodeweb_viewer.model.lines.attribute.vertex.attribute,
    element: "vertex",
    coloring: modelLinesCommonStyle.modelLineColoring,
    mutateColoring: modelLinesCommonStyle.mutateModelLinesColoring,
    mutateTypeColoring: modelLinesCommonStyle.mutateModelLinesTypeColoring,
    typeComponentIds: dataStore.getLinesGeodeIds,
  });
  return {
    modelLinesVertexAttributeName: attribute.name,
    modelLinesVertexAttributeTimeStep: attribute.timeStep,
    setModelLinesVertexAttributeTimeStep: attribute.setTimeStep,
    modelLinesVertexAttributeItem: attribute.item,
    modelLinesVertexAttributeRange: attribute.range,
    modelLinesVertexAttributeColorMap: attribute.colorMap,
    modelLinesVertexAttributeStoredConfig: attribute.storedConfig,
    setModelLinesVertexAttribute: attribute.setAttribute,
    setModelLinesVertexAttributeName: attribute.setName,
    setModelLinesVertexAttributeItem: attribute.setItem,
    setModelLinesVertexAttributeRange: attribute.setRange,
    setModelLinesVertexAttributeColorMap: attribute.setColorMap,
    modelLinesVertexAttributeNoDataColor: attribute.noDataColor,
    setModelLinesVertexAttributeNoDataColor: attribute.setNoDataColor,
  };
}

export { useModelLinesVertexAttribute };
