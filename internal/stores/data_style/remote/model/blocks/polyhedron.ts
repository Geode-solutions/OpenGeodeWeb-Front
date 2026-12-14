import {
  type ComponentAttribute,
  useRemoteComponentAttribute,
} from "@ogw_internal/stores/data_style/remote/model/component_attribute";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useRemoteModelBlocksCommonStyle } from "./common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

interface UseModelBlocksPolyhedronAttributeReturn {
  modelBlocksRemotePolyhedronAttributeName: ComponentAttribute["name"];
  modelBlocksRemotePolyhedronAttributeTimeStep: ComponentAttribute["timeStep"];
  setModelBlocksRemotePolyhedronAttributeTimeStep: ComponentAttribute["setTimeStep"];
  modelBlocksRemotePolyhedronAttributeItem: ComponentAttribute["item"];
  modelBlocksRemotePolyhedronAttributeRange: ComponentAttribute["range"];
  modelBlocksRemotePolyhedronAttributeColorMap: ComponentAttribute["colorMap"];
  modelBlocksRemotePolyhedronAttributeStoredConfig: ComponentAttribute["storedConfig"];
  setModelBlocksRemotePolyhedronAttribute: ComponentAttribute["setAttribute"];
  setModelBlocksRemotePolyhedronAttributeName: ComponentAttribute["setName"];
  setModelBlocksRemotePolyhedronAttributeItem: ComponentAttribute["setItem"];
  setModelBlocksRemotePolyhedronAttributeRange: ComponentAttribute["setRange"];
  setModelBlocksRemotePolyhedronAttributeColorMap: ComponentAttribute["setColorMap"];
  modelBlocksRemotePolyhedronAttributeNoDataColor: ComponentAttribute["noDataColor"];
  setModelBlocksRemotePolyhedronAttributeNoDataColor: ComponentAttribute["setNoDataColor"];
}

// The coloring of the blocks by an attribute of their polyhedrons
function useRemoteModelBlocksPolyhedronAttribute(
  viewerId: ViewerId,
): UseModelBlocksPolyhedronAttributeReturn {
  const dataStore = useDataStore();
  const modelBlocksCommonStyle = useRemoteModelBlocksCommonStyle(viewerId);
  const attribute = useRemoteComponentAttribute({
    viewerId,
    schema: viewer_schemas.opengeodeweb_viewer.model.blocks.attribute.polyhedron.attribute,
    element: "polyhedron",
    coloring: modelBlocksCommonStyle.modelBlockRemoteColoring,
    mutateColoring: modelBlocksCommonStyle.mutateModelBlocksRemoteColoring,
    mutateTypeColoring: modelBlocksCommonStyle.mutateModelBlocksRemoteTypeColoring,
    typeComponentIds: dataStore.getBlocksGeodeIds,
  });
  return {
    modelBlocksRemotePolyhedronAttributeName: attribute.name,
    modelBlocksRemotePolyhedronAttributeTimeStep: attribute.timeStep,
    setModelBlocksRemotePolyhedronAttributeTimeStep: attribute.setTimeStep,
    modelBlocksRemotePolyhedronAttributeItem: attribute.item,
    modelBlocksRemotePolyhedronAttributeRange: attribute.range,
    modelBlocksRemotePolyhedronAttributeColorMap: attribute.colorMap,
    modelBlocksRemotePolyhedronAttributeStoredConfig: attribute.storedConfig,
    setModelBlocksRemotePolyhedronAttribute: attribute.setAttribute,
    setModelBlocksRemotePolyhedronAttributeName: attribute.setName,
    setModelBlocksRemotePolyhedronAttributeItem: attribute.setItem,
    setModelBlocksRemotePolyhedronAttributeRange: attribute.setRange,
    setModelBlocksRemotePolyhedronAttributeColorMap: attribute.setColorMap,
    modelBlocksRemotePolyhedronAttributeNoDataColor: attribute.noDataColor,
    setModelBlocksRemotePolyhedronAttributeNoDataColor: attribute.setNoDataColor,
  };
}

export { useRemoteModelBlocksPolyhedronAttribute };
