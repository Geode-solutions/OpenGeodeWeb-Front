import {
  type ComponentAttribute,
  useComponentAttribute,
} from "@ogw_internal/stores/data_style/model/component_attribute";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useModelBlocksCommonStyle } from "./common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

interface UseModelBlocksVertexAttributeReturn {
  modelBlocksVertexAttributeName: ComponentAttribute["name"];
  modelBlocksVertexAttributeTimeStep: ComponentAttribute["timeStep"];
  setModelBlocksVertexAttributeTimeStep: ComponentAttribute["setTimeStep"];
  modelBlocksVertexAttributeItem: ComponentAttribute["item"];
  modelBlocksVertexAttributeRange: ComponentAttribute["range"];
  modelBlocksVertexAttributeColorMap: ComponentAttribute["colorMap"];
  modelBlocksVertexAttributeStoredConfig: ComponentAttribute["storedConfig"];
  setModelBlocksVertexAttribute: ComponentAttribute["setAttribute"];
  setModelBlocksVertexAttributeName: ComponentAttribute["setName"];
  setModelBlocksVertexAttributeItem: ComponentAttribute["setItem"];
  setModelBlocksVertexAttributeRange: ComponentAttribute["setRange"];
  setModelBlocksVertexAttributeColorMap: ComponentAttribute["setColorMap"];
  modelBlocksVertexAttributeNoDataColor: ComponentAttribute["noDataColor"];
  setModelBlocksVertexAttributeNoDataColor: ComponentAttribute["setNoDataColor"];
}

// The coloring of the blocks by an attribute of their vertexs
function useModelBlocksVertexAttribute(viewerId: ViewerId): UseModelBlocksVertexAttributeReturn {
  const dataStore = useDataStore();
  const modelBlocksCommonStyle = useModelBlocksCommonStyle(viewerId);
  const attribute = useComponentAttribute({
    viewerId,
    schema: viewer_schemas.opengeodeweb_viewer.model.blocks.attribute.vertex.attribute,
    element: "vertex",
    coloring: modelBlocksCommonStyle.modelBlockColoring,
    mutateColoring: modelBlocksCommonStyle.mutateModelBlocksColoring,
    mutateTypeColoring: modelBlocksCommonStyle.mutateModelBlocksTypeColoring,
    typeComponentIds: dataStore.getBlocksGeodeIds,
  });
  return {
    modelBlocksVertexAttributeName: attribute.name,
    modelBlocksVertexAttributeTimeStep: attribute.timeStep,
    setModelBlocksVertexAttributeTimeStep: attribute.setTimeStep,
    modelBlocksVertexAttributeItem: attribute.item,
    modelBlocksVertexAttributeRange: attribute.range,
    modelBlocksVertexAttributeColorMap: attribute.colorMap,
    modelBlocksVertexAttributeStoredConfig: attribute.storedConfig,
    setModelBlocksVertexAttribute: attribute.setAttribute,
    setModelBlocksVertexAttributeName: attribute.setName,
    setModelBlocksVertexAttributeItem: attribute.setItem,
    setModelBlocksVertexAttributeRange: attribute.setRange,
    setModelBlocksVertexAttributeColorMap: attribute.setColorMap,
    modelBlocksVertexAttributeNoDataColor: attribute.noDataColor,
    setModelBlocksVertexAttributeNoDataColor: attribute.setNoDataColor,
  };
}

export { useModelBlocksVertexAttribute };
