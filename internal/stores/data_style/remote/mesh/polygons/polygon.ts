import type { AttributeColorMap, AttributeTimeStep } from "@ogw_front/types/attribute";
import type {
  AttributeItem,
  AttributeName,
  AttributeRangeMaximum,
  AttributeRangeMinimum,
  ColorRGBA,
} from "@geode/opengeodeweb-viewer/schema_types";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { ValidAttributeInput } from "@ogw_internal/stores/data_style/remote/attribute_types";
// Third party imports
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { isAttributeValid } from "@ogw_internal/stores/data_style/remote/attribute_valid";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import {
  useRemoteMeshPolygonsPolygonAttributeConfig,
  useRemoteMeshPolygonsPolygonAttributeConfigValues,
  useRemoteMeshPolygonsPolygonAttributeConfigWriter,
} from "./polygon_config";
import type { UseMeshPolygonsPolygonAttributeStyleReturn } from "./polygon_attribute";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { useLightRestyle } from "@ogw_internal/stores/data_style/light/restyle";
import { useRemoteAttributeTimeStepStyle } from "@ogw_internal/stores/data_style/remote/time_step";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const attributeNamesSchema = back_schemas.opengeodeweb_back.polygon_attribute_names;
const meshPolygonsPolygonAttributeSchemas =
  viewer_schemas.opengeodeweb_viewer.mesh.polygons.attribute.polygon;

// oxlint-disable-next-line max-lines-per-function
function useRemoteMeshPolygonsPolygonAttributeStyle(
  viewerId: ViewerId,
): UseMeshPolygonsPolygonAttributeStyleReturn {
  const { attributeTimeStep, setAttributeTimeStep, seriesArrayName } =
    useRemoteAttributeTimeStepStyle(viewerId);
  const viewerStore = useViewerStore();
  const { restyleLightItem } = useLightRestyle(viewerId);
  const {
    meshPolygonsRemotePolygonAttribute,
    meshPolygonsRemotePolygonAttributeName,
    meshPolygonsRemotePolygonAttributeLastItem,
    meshPolygonsRemotePolygonAttributeItem,
    meshPolygonsRemotePolygonAttributeStoredConfig,
  } = useRemoteMeshPolygonsPolygonAttributeConfig(viewerId);
  const {
    meshPolygonsRemotePolygonAttributeRange,
    meshPolygonsRemotePolygonAttributeColorMap,
    meshPolygonsRemotePolygonAttributeNoDataColor,
  } = useRemoteMeshPolygonsPolygonAttributeConfigValues(viewerId);
  const {
    mutateMeshPolygonsRemotePolygonStyle,
    setMeshPolygonsRemotePolygonAttributeStoredConfig,
  } = useRemoteMeshPolygonsPolygonAttributeConfigWriter(viewerId);
  function meshPolygonsRemotePolygonAttributeTimeStep(
    meshId: MeshId,
  ): AttributeTimeStep | undefined {
    return attributeTimeStep(
      meshId,
      attributeNamesSchema.$id,
      meshPolygonsRemotePolygonAttribute(meshId).name,
    );
  }
  async function setMeshPolygonsRemotePolygonAttribute(
    meshId: MeshId,
    {
      name,
      item,
      minimum,
      maximum,
      colorMap,
      no_data_color = DEFAULT_NO_DATA_COLOR,
    }: ValidAttributeInput,
  ): Promise<unknown> {
    await mutateMeshPolygonsRemotePolygonStyle(meshId, { name, item });
    await setMeshPolygonsRemotePolygonAttributeStoredConfig(meshId, name, item, {
      minimum,
      maximum,
      colorMap,
      no_data_color,
    });
    const points = [...getRGBPointsFromPreset(colorMap)];
    const schema = meshPolygonsPolygonAttributeSchemas.attribute;
    const params = {
      viewer_id: viewerId,
      id: meshId,
      name: seriesArrayName(meshId, attributeNamesSchema.$id, name),
      item,
      points,
      minimum,
      maximum,
      no_data_color,
    };
    const result = await viewerStore.request({ schema, params });
    // The light view shows the no-data color of the attribute
    restyleLightItem(meshId);
    return result;
  }
  async function applyPolygonAttribute(meshId: MeshId): Promise<unknown> {
    const name = meshPolygonsRemotePolygonAttributeName(meshId);
    const item = meshPolygonsRemotePolygonAttributeItem(meshId);
    const storedConfig = meshPolygonsRemotePolygonAttributeStoredConfig(meshId, name, item);
    const attribute = {
      name,
      item,
      minimum: storedConfig.minimum,
      maximum: storedConfig.maximum,
      colorMap: storedConfig.colorMap,
      no_data_color: storedConfig.no_data_color,
    };
    if (isAttributeValid(attribute)) {
      const result = await setMeshPolygonsRemotePolygonAttribute(meshId, attribute);
      return result;
    }
    return undefined;
  }
  async function setMeshPolygonsRemotePolygonAttributeName(
    meshId: MeshId,
    name: AttributeName,
  ): Promise<unknown> {
    const item = meshPolygonsRemotePolygonAttributeLastItem(meshId, name);
    await mutateMeshPolygonsRemotePolygonStyle(meshId, { name, item });
    return applyPolygonAttribute(meshId);
  }
  async function setMeshPolygonsRemotePolygonAttributeItem(
    meshId: MeshId,
    item: AttributeItem,
  ): Promise<unknown> {
    await mutateMeshPolygonsRemotePolygonStyle(meshId, { item });
    return applyPolygonAttribute(meshId);
  }
  async function setMeshPolygonsRemotePolygonAttributeTimeStep(
    meshId: MeshId,
    timeStep: AttributeTimeStep,
  ): Promise<unknown> {
    const name = meshPolygonsRemotePolygonAttributeName(meshId);
    if (name === undefined) {
      return undefined;
    }
    await setAttributeTimeStep(meshId, attributeNamesSchema.$id, name, timeStep);
    return applyPolygonAttribute(meshId);
  }
  async function setMeshPolygonsRemotePolygonAttributeRange(
    meshId: MeshId,
    minimum: AttributeRangeMinimum,
    maximum: AttributeRangeMaximum,
  ): Promise<unknown> {
    const name = meshPolygonsRemotePolygonAttributeName(meshId);
    const item = meshPolygonsRemotePolygonAttributeItem(meshId);
    await setMeshPolygonsRemotePolygonAttributeStoredConfig(meshId, name, item, {
      minimum,
      maximum,
    });
    return applyPolygonAttribute(meshId);
  }
  async function setMeshPolygonsRemotePolygonAttributeColorMap(
    meshId: MeshId,
    colorMap: AttributeColorMap,
  ): Promise<unknown> {
    const name = meshPolygonsRemotePolygonAttributeName(meshId);
    const item = meshPolygonsRemotePolygonAttributeItem(meshId);
    await setMeshPolygonsRemotePolygonAttributeStoredConfig(meshId, name, item, {
      colorMap,
    });
    return applyPolygonAttribute(meshId);
  }
  async function setMeshPolygonsRemotePolygonAttributeNoDataColor(
    meshId: MeshId,
    no_data_color: ColorRGBA,
  ): Promise<unknown> {
    const name = meshPolygonsRemotePolygonAttributeName(meshId);
    const item = meshPolygonsRemotePolygonAttributeItem(meshId);
    const storedConfig = meshPolygonsRemotePolygonAttributeStoredConfig(meshId, name, item);
    await setMeshPolygonsRemotePolygonAttributeStoredConfig(meshId, name, item, {
      ...storedConfig,
      no_data_color,
    });
    return applyPolygonAttribute(meshId);
  }
  return {
    meshPolygonsRemotePolygonAttributeName,
    meshPolygonsRemotePolygonAttributeTimeStep,
    setMeshPolygonsRemotePolygonAttributeTimeStep,
    meshPolygonsRemotePolygonAttributeItem,
    meshPolygonsRemotePolygonAttributeRange,
    meshPolygonsRemotePolygonAttributeColorMap,
    meshPolygonsRemotePolygonAttributeStoredConfig,
    setMeshPolygonsRemotePolygonAttribute,
    setMeshPolygonsRemotePolygonAttributeName,
    setMeshPolygonsRemotePolygonAttributeItem,
    setMeshPolygonsRemotePolygonAttributeRange,
    setMeshPolygonsRemotePolygonAttributeColorMap,
    meshPolygonsRemotePolygonAttributeNoDataColor,
    setMeshPolygonsRemotePolygonAttributeNoDataColor,
  };
}
export { useRemoteMeshPolygonsPolygonAttributeStyle };
