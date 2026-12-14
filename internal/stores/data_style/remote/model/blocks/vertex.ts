import {
  type ComponentAttribute,
  useRemoteComponentAttribute,
} from "@ogw_internal/stores/data_style/remote/model/component_attribute";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useRemoteModelBlocksCommonStyle } from "./common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

interface UseModelBlocksVertexAttributeReturn {
  modelBlocksRemoteVertexAttributeName: ComponentAttribute["name"];
  modelBlocksRemoteVertexAttributeTimeStep: ComponentAttribute["timeStep"];
  setModelBlocksRemoteVertexAttributeTimeStep: ComponentAttribute["setTimeStep"];
  modelBlocksRemoteVertexAttributeItem: ComponentAttribute["item"];
  modelBlocksRemoteVertexAttributeRange: ComponentAttribute["range"];
  modelBlocksRemoteVertexAttributeColorMap: ComponentAttribute["colorMap"];
  modelBlocksRemoteVertexAttributeStoredConfig: ComponentAttribute["storedConfig"];
  setModelBlocksRemoteVertexAttribute: ComponentAttribute["setAttribute"];
  setModelBlocksRemoteVertexAttributeName: ComponentAttribute["setName"];
  setModelBlocksRemoteVertexAttributeItem: ComponentAttribute["setItem"];
  setModelBlocksRemoteVertexAttributeRange: ComponentAttribute["setRange"];
  setModelBlocksRemoteVertexAttributeColorMap: ComponentAttribute["setColorMap"];
  modelBlocksRemoteVertexAttributeNoDataColor: ComponentAttribute["noDataColor"];
  setModelBlocksRemoteVertexAttributeNoDataColor: ComponentAttribute["setNoDataColor"];
}

// The coloring of the blocks by an attribute of their vertexs
function useRemoteModelBlocksVertexAttribute(
  viewerId: ViewerId,
): UseModelBlocksVertexAttributeReturn {
  const dataStore = useDataStore();
  const modelBlocksCommonStyle = useRemoteModelBlocksCommonStyle(viewerId);
  const attribute = useRemoteComponentAttribute({
    viewerId,
    schema: viewer_schemas.opengeodeweb_viewer.model.blocks.attribute.vertex.attribute,
    element: "vertex",
    coloring: modelBlocksCommonStyle.modelBlockRemoteColoring,
    mutateColoring: modelBlocksCommonStyle.mutateModelBlocksRemoteColoring,
    mutateTypeColoring: modelBlocksCommonStyle.mutateModelBlocksRemoteTypeColoring,
    typeComponentIds: dataStore.getBlocksGeodeIds,
  });
  return {
    modelBlocksRemoteVertexAttributeName: attribute.name,
    modelBlocksRemoteVertexAttributeTimeStep: attribute.timeStep,
    setModelBlocksRemoteVertexAttributeTimeStep: attribute.setTimeStep,
    modelBlocksRemoteVertexAttributeItem: attribute.item,
    modelBlocksRemoteVertexAttributeRange: attribute.range,
    modelBlocksRemoteVertexAttributeColorMap: attribute.colorMap,
    modelBlocksRemoteVertexAttributeStoredConfig: attribute.storedConfig,
    setModelBlocksRemoteVertexAttribute: attribute.setAttribute,
    setModelBlocksRemoteVertexAttributeName: attribute.setName,
    setModelBlocksRemoteVertexAttributeItem: attribute.setItem,
    setModelBlocksRemoteVertexAttributeRange: attribute.setRange,
    setModelBlocksRemoteVertexAttributeColorMap: attribute.setColorMap,
    modelBlocksRemoteVertexAttributeNoDataColor: attribute.noDataColor,
    setModelBlocksRemoteVertexAttributeNoDataColor: attribute.setNoDataColor,
  };
}

export { useRemoteModelBlocksVertexAttribute };
