import {
  type ComponentAttribute,
  useComponentAttribute,
} from "@ogw_internal/stores/data_style/model/component_attribute";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useModelSurfacesCommonStyle } from "./common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

interface UseModelSurfacesPolygonAttributeReturn {
  modelSurfacesPolygonAttributeName: ComponentAttribute["name"];
  modelSurfacesPolygonAttributeTimeStep: ComponentAttribute["timeStep"];
  setModelSurfacesPolygonAttributeTimeStep: ComponentAttribute["setTimeStep"];
  modelSurfacesPolygonAttributeItem: ComponentAttribute["item"];
  modelSurfacesPolygonAttributeRange: ComponentAttribute["range"];
  modelSurfacesPolygonAttributeColorMap: ComponentAttribute["colorMap"];
  modelSurfacesPolygonAttributeStoredConfig: ComponentAttribute["storedConfig"];
  setModelSurfacesPolygonAttribute: ComponentAttribute["setAttribute"];
  setModelSurfacesPolygonAttributeName: ComponentAttribute["setName"];
  setModelSurfacesPolygonAttributeItem: ComponentAttribute["setItem"];
  setModelSurfacesPolygonAttributeRange: ComponentAttribute["setRange"];
  setModelSurfacesPolygonAttributeColorMap: ComponentAttribute["setColorMap"];
  modelSurfacesPolygonAttributeNoDataColor: ComponentAttribute["noDataColor"];
  setModelSurfacesPolygonAttributeNoDataColor: ComponentAttribute["setNoDataColor"];
}

// The coloring of the surfaces by an attribute of their polygons
function useModelSurfacesPolygonAttribute(
  viewerId: ViewerId,
): UseModelSurfacesPolygonAttributeReturn {
  const dataStore = useDataStore();
  const modelSurfacesCommonStyle = useModelSurfacesCommonStyle(viewerId);
  const attribute = useComponentAttribute({
    viewerId,
    schema: viewer_schemas.opengeodeweb_viewer.model.surfaces.attribute.polygon.attribute,
    element: "polygon",
    coloring: modelSurfacesCommonStyle.modelSurfaceColoring,
    mutateColoring: modelSurfacesCommonStyle.mutateModelSurfacesColoring,
    mutateTypeColoring: modelSurfacesCommonStyle.mutateModelSurfacesTypeColoring,
    typeComponentIds: dataStore.getSurfacesGeodeIds,
  });
  return {
    modelSurfacesPolygonAttributeName: attribute.name,
    modelSurfacesPolygonAttributeTimeStep: attribute.timeStep,
    setModelSurfacesPolygonAttributeTimeStep: attribute.setTimeStep,
    modelSurfacesPolygonAttributeItem: attribute.item,
    modelSurfacesPolygonAttributeRange: attribute.range,
    modelSurfacesPolygonAttributeColorMap: attribute.colorMap,
    modelSurfacesPolygonAttributeStoredConfig: attribute.storedConfig,
    setModelSurfacesPolygonAttribute: attribute.setAttribute,
    setModelSurfacesPolygonAttributeName: attribute.setName,
    setModelSurfacesPolygonAttributeItem: attribute.setItem,
    setModelSurfacesPolygonAttributeRange: attribute.setRange,
    setModelSurfacesPolygonAttributeColorMap: attribute.setColorMap,
    modelSurfacesPolygonAttributeNoDataColor: attribute.noDataColor,
    setModelSurfacesPolygonAttributeNoDataColor: attribute.setNoDataColor,
  };
}

export { useModelSurfacesPolygonAttribute };
