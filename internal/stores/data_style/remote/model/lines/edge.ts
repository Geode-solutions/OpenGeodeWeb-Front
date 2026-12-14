import {
  type ComponentAttribute,
  useRemoteComponentAttribute,
} from "@ogw_internal/stores/data_style/remote/model/component_attribute";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useRemoteModelLinesCommonStyle } from "./common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

interface UseModelLinesEdgeAttributeReturn {
  modelLinesRemoteEdgeAttributeName: ComponentAttribute["name"];
  modelLinesRemoteEdgeAttributeTimeStep: ComponentAttribute["timeStep"];
  setModelLinesRemoteEdgeAttributeTimeStep: ComponentAttribute["setTimeStep"];
  modelLinesRemoteEdgeAttributeItem: ComponentAttribute["item"];
  modelLinesRemoteEdgeAttributeRange: ComponentAttribute["range"];
  modelLinesRemoteEdgeAttributeColorMap: ComponentAttribute["colorMap"];
  modelLinesRemoteEdgeAttributeStoredConfig: ComponentAttribute["storedConfig"];
  setModelLinesRemoteEdgeAttribute: ComponentAttribute["setAttribute"];
  setModelLinesRemoteEdgeAttributeName: ComponentAttribute["setName"];
  setModelLinesRemoteEdgeAttributeItem: ComponentAttribute["setItem"];
  setModelLinesRemoteEdgeAttributeRange: ComponentAttribute["setRange"];
  setModelLinesRemoteEdgeAttributeColorMap: ComponentAttribute["setColorMap"];
  modelLinesRemoteEdgeAttributeNoDataColor: ComponentAttribute["noDataColor"];
  setModelLinesRemoteEdgeAttributeNoDataColor: ComponentAttribute["setNoDataColor"];
}

// The coloring of the lines by an attribute of their edges
function useRemoteModelLinesEdgeAttribute(viewerId: ViewerId): UseModelLinesEdgeAttributeReturn {
  const dataStore = useDataStore();
  const modelLinesCommonStyle = useRemoteModelLinesCommonStyle(viewerId);
  const attribute = useRemoteComponentAttribute({
    viewerId,
    schema: viewer_schemas.opengeodeweb_viewer.model.lines.attribute.edge.attribute,
    element: "edge",
    coloring: modelLinesCommonStyle.modelLineRemoteColoring,
    mutateColoring: modelLinesCommonStyle.mutateModelLinesRemoteColoring,
    mutateTypeColoring: modelLinesCommonStyle.mutateModelLinesRemoteTypeColoring,
    typeComponentIds: dataStore.getLinesGeodeIds,
  });
  return {
    modelLinesRemoteEdgeAttributeName: attribute.name,
    modelLinesRemoteEdgeAttributeTimeStep: attribute.timeStep,
    setModelLinesRemoteEdgeAttributeTimeStep: attribute.setTimeStep,
    modelLinesRemoteEdgeAttributeItem: attribute.item,
    modelLinesRemoteEdgeAttributeRange: attribute.range,
    modelLinesRemoteEdgeAttributeColorMap: attribute.colorMap,
    modelLinesRemoteEdgeAttributeStoredConfig: attribute.storedConfig,
    setModelLinesRemoteEdgeAttribute: attribute.setAttribute,
    setModelLinesRemoteEdgeAttributeName: attribute.setName,
    setModelLinesRemoteEdgeAttributeItem: attribute.setItem,
    setModelLinesRemoteEdgeAttributeRange: attribute.setRange,
    setModelLinesRemoteEdgeAttributeColorMap: attribute.setColorMap,
    modelLinesRemoteEdgeAttributeNoDataColor: attribute.noDataColor,
    setModelLinesRemoteEdgeAttributeNoDataColor: attribute.setNoDataColor,
  };
}

export { useRemoteModelLinesEdgeAttribute };
