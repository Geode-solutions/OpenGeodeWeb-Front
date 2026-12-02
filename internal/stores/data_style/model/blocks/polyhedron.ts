import {
  type ComponentAttribute,
  useComponentAttribute,
} from "@ogw_internal/stores/data_style/model/component_attribute";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useModelBlocksCommonStyle } from "./common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

interface UseModelBlocksPolyhedronAttributeReturn {
  modelBlocksPolyhedronAttributeName: ComponentAttribute["name"];
  modelBlocksPolyhedronAttributeTimeStep: ComponentAttribute["timeStep"];
  setModelBlocksPolyhedronAttributeTimeStep: ComponentAttribute["setTimeStep"];
  modelBlocksPolyhedronAttributeItem: ComponentAttribute["item"];
  modelBlocksPolyhedronAttributeRange: ComponentAttribute["range"];
  modelBlocksPolyhedronAttributeColorMap: ComponentAttribute["colorMap"];
  modelBlocksPolyhedronAttributeStoredConfig: ComponentAttribute["storedConfig"];
  setModelBlocksPolyhedronAttribute: ComponentAttribute["setAttribute"];
  setModelBlocksPolyhedronAttributeName: ComponentAttribute["setName"];
  setModelBlocksPolyhedronAttributeItem: ComponentAttribute["setItem"];
  setModelBlocksPolyhedronAttributeRange: ComponentAttribute["setRange"];
  setModelBlocksPolyhedronAttributeColorMap: ComponentAttribute["setColorMap"];
  modelBlocksPolyhedronAttributeNoDataColor: ComponentAttribute["noDataColor"];
  setModelBlocksPolyhedronAttributeNoDataColor: ComponentAttribute["setNoDataColor"];
}

// The coloring of the blocks by an attribute of their polyhedrons
function useModelBlocksPolyhedronAttribute(
  viewerId: ViewerId,
): UseModelBlocksPolyhedronAttributeReturn {
  const dataStore = useDataStore();
  const modelBlocksCommonStyle = useModelBlocksCommonStyle(viewerId);
  const attribute = useComponentAttribute({
    viewerId,
    schema: viewer_schemas.opengeodeweb_viewer.model.blocks.attribute.polyhedron.attribute,
    element: "polyhedron",
    coloring: modelBlocksCommonStyle.modelBlockColoring,
    mutateColoring: modelBlocksCommonStyle.mutateModelBlocksColoring,
    mutateTypeColoring: modelBlocksCommonStyle.mutateModelBlocksTypeColoring,
    typeComponentIds: dataStore.getBlocksGeodeIds,
  });
  return {
    modelBlocksPolyhedronAttributeName: attribute.name,
    modelBlocksPolyhedronAttributeTimeStep: attribute.timeStep,
    setModelBlocksPolyhedronAttributeTimeStep: attribute.setTimeStep,
    modelBlocksPolyhedronAttributeItem: attribute.item,
    modelBlocksPolyhedronAttributeRange: attribute.range,
    modelBlocksPolyhedronAttributeColorMap: attribute.colorMap,
    modelBlocksPolyhedronAttributeStoredConfig: attribute.storedConfig,
    setModelBlocksPolyhedronAttribute: attribute.setAttribute,
    setModelBlocksPolyhedronAttributeName: attribute.setName,
    setModelBlocksPolyhedronAttributeItem: attribute.setItem,
    setModelBlocksPolyhedronAttributeRange: attribute.setRange,
    setModelBlocksPolyhedronAttributeColorMap: attribute.setColorMap,
    modelBlocksPolyhedronAttributeNoDataColor: attribute.noDataColor,
    setModelBlocksPolyhedronAttributeNoDataColor: attribute.setNoDataColor,
  };
}

export { useModelBlocksPolyhedronAttribute };
