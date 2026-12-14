import {
  type ComponentAttribute,
  useRemoteComponentAttribute,
} from "@ogw_internal/stores/data_style/remote/model/component_attribute";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useRemoteModelSurfacesCommonStyle } from "./common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

interface UseModelSurfacesPolygonAttributeReturn {
  modelSurfacesRemotePolygonAttributeName: ComponentAttribute["name"];
  modelSurfacesRemotePolygonAttributeTimeStep: ComponentAttribute["timeStep"];
  setModelSurfacesRemotePolygonAttributeTimeStep: ComponentAttribute["setTimeStep"];
  modelSurfacesRemotePolygonAttributeItem: ComponentAttribute["item"];
  modelSurfacesRemotePolygonAttributeRange: ComponentAttribute["range"];
  modelSurfacesRemotePolygonAttributeColorMap: ComponentAttribute["colorMap"];
  modelSurfacesRemotePolygonAttributeStoredConfig: ComponentAttribute["storedConfig"];
  setModelSurfacesRemotePolygonAttribute: ComponentAttribute["setAttribute"];
  setModelSurfacesRemotePolygonAttributeName: ComponentAttribute["setName"];
  setModelSurfacesRemotePolygonAttributeItem: ComponentAttribute["setItem"];
  setModelSurfacesRemotePolygonAttributeRange: ComponentAttribute["setRange"];
  setModelSurfacesRemotePolygonAttributeColorMap: ComponentAttribute["setColorMap"];
  modelSurfacesRemotePolygonAttributeNoDataColor: ComponentAttribute["noDataColor"];
  setModelSurfacesRemotePolygonAttributeNoDataColor: ComponentAttribute["setNoDataColor"];
}

// The coloring of the surfaces by an attribute of their polygons
function useRemoteModelSurfacesPolygonAttribute(
  viewerId: ViewerId,
): UseModelSurfacesPolygonAttributeReturn {
  const dataStore = useDataStore();
  const modelSurfacesCommonStyle = useRemoteModelSurfacesCommonStyle(viewerId);
  const attribute = useRemoteComponentAttribute({
    viewerId,
    schema: viewer_schemas.opengeodeweb_viewer.model.surfaces.attribute.polygon.attribute,
    element: "polygon",
    coloring: modelSurfacesCommonStyle.modelSurfaceRemoteColoring,
    mutateColoring: modelSurfacesCommonStyle.mutateModelSurfacesRemoteColoring,
    mutateTypeColoring: modelSurfacesCommonStyle.mutateModelSurfacesRemoteTypeColoring,
    typeComponentIds: dataStore.getSurfacesGeodeIds,
  });
  return {
    modelSurfacesRemotePolygonAttributeName: attribute.name,
    modelSurfacesRemotePolygonAttributeTimeStep: attribute.timeStep,
    setModelSurfacesRemotePolygonAttributeTimeStep: attribute.setTimeStep,
    modelSurfacesRemotePolygonAttributeItem: attribute.item,
    modelSurfacesRemotePolygonAttributeRange: attribute.range,
    modelSurfacesRemotePolygonAttributeColorMap: attribute.colorMap,
    modelSurfacesRemotePolygonAttributeStoredConfig: attribute.storedConfig,
    setModelSurfacesRemotePolygonAttribute: attribute.setAttribute,
    setModelSurfacesRemotePolygonAttributeName: attribute.setName,
    setModelSurfacesRemotePolygonAttributeItem: attribute.setItem,
    setModelSurfacesRemotePolygonAttributeRange: attribute.setRange,
    setModelSurfacesRemotePolygonAttributeColorMap: attribute.setColorMap,
    modelSurfacesRemotePolygonAttributeNoDataColor: attribute.noDataColor,
    setModelSurfacesRemotePolygonAttributeNoDataColor: attribute.setNoDataColor,
  };
}

export { useRemoteModelSurfacesPolygonAttribute };
