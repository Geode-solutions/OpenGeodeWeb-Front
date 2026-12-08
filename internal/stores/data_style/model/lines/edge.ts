import {
  type ComponentAttribute,
  useComponentAttribute,
} from "@ogw_internal/stores/data_style/model/component_attribute";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useModelLinesCommonStyle } from "./common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

interface UseModelLinesEdgeAttributeReturn {
  modelLinesEdgeAttributeName: ComponentAttribute["name"];
  modelLinesEdgeAttributeTimeStep: ComponentAttribute["timeStep"];
  setModelLinesEdgeAttributeTimeStep: ComponentAttribute["setTimeStep"];
  modelLinesEdgeAttributeItem: ComponentAttribute["item"];
  modelLinesEdgeAttributeRange: ComponentAttribute["range"];
  modelLinesEdgeAttributeColorMap: ComponentAttribute["colorMap"];
  modelLinesEdgeAttributeStoredConfig: ComponentAttribute["storedConfig"];
  setModelLinesEdgeAttribute: ComponentAttribute["setAttribute"];
  setModelLinesEdgeAttributeName: ComponentAttribute["setName"];
  setModelLinesEdgeAttributeItem: ComponentAttribute["setItem"];
  setModelLinesEdgeAttributeRange: ComponentAttribute["setRange"];
  setModelLinesEdgeAttributeColorMap: ComponentAttribute["setColorMap"];
  modelLinesEdgeAttributeNoDataColor: ComponentAttribute["noDataColor"];
  setModelLinesEdgeAttributeNoDataColor: ComponentAttribute["setNoDataColor"];
}

// The coloring of the lines by an attribute of their edges
function useModelLinesEdgeAttribute(viewerId: ViewerId): UseModelLinesEdgeAttributeReturn {
  const dataStore = useDataStore();
  const modelLinesCommonStyle = useModelLinesCommonStyle(viewerId);
  const attribute = useComponentAttribute({
    viewerId,
    schema: viewer_schemas.opengeodeweb_viewer.model.lines.attribute.edge.attribute,
    element: "edge",
    coloring: modelLinesCommonStyle.modelLineColoring,
    mutateColoring: modelLinesCommonStyle.mutateModelLinesColoring,
    mutateTypeColoring: modelLinesCommonStyle.mutateModelLinesTypeColoring,
    typeComponentIds: dataStore.getLinesGeodeIds,
  });
  return {
    modelLinesEdgeAttributeName: attribute.name,
    modelLinesEdgeAttributeTimeStep: attribute.timeStep,
    setModelLinesEdgeAttributeTimeStep: attribute.setTimeStep,
    modelLinesEdgeAttributeItem: attribute.item,
    modelLinesEdgeAttributeRange: attribute.range,
    modelLinesEdgeAttributeColorMap: attribute.colorMap,
    modelLinesEdgeAttributeStoredConfig: attribute.storedConfig,
    setModelLinesEdgeAttribute: attribute.setAttribute,
    setModelLinesEdgeAttributeName: attribute.setName,
    setModelLinesEdgeAttributeItem: attribute.setItem,
    setModelLinesEdgeAttributeRange: attribute.setRange,
    setModelLinesEdgeAttributeColorMap: attribute.setColorMap,
    modelLinesEdgeAttributeNoDataColor: attribute.noDataColor,
    setModelLinesEdgeAttributeNoDataColor: attribute.setNoDataColor,
  };
}

export { useModelLinesEdgeAttribute };
