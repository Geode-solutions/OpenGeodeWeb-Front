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
  useRemoteMeshPolygonsVertexAttributeConfig,
  useRemoteMeshPolygonsVertexAttributeConfigValues,
  useRemoteMeshPolygonsVertexAttributeConfigWriter,
} from "./vertex_config";
import type { UseMeshPolygonsVertexAttributeStyleReturn } from "./vertex_attribute";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { useLightRestyle } from "@ogw_internal/stores/data_style/light/restyle";
import { useRemoteAttributeTimeStepStyle } from "@ogw_internal/stores/data_style/remote/time_step";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const attributeNamesSchema = back_schemas.opengeodeweb_back.vertex_attribute_names;
const meshPolygonsVertexAttributeSchemas =
  viewer_schemas.opengeodeweb_viewer.mesh.polygons.attribute.vertex;

// oxlint-disable-next-line max-lines-per-function
function useRemoteMeshPolygonsVertexAttributeStyle(
  viewerId: ViewerId,
): UseMeshPolygonsVertexAttributeStyleReturn {
  const { attributeTimeStep, setAttributeTimeStep, seriesArrayName } =
    useRemoteAttributeTimeStepStyle(viewerId);
  const viewerStore = useViewerStore();
  const { restyleLightItem } = useLightRestyle(viewerId);
  const {
    meshPolygonsRemoteVertexAttribute,
    meshPolygonsRemoteVertexAttributeName,
    meshPolygonsRemoteVertexAttributeLastItem,
    meshPolygonsRemoteVertexAttributeItem,
    meshPolygonsRemoteVertexAttributeStoredConfig,
  } = useRemoteMeshPolygonsVertexAttributeConfig(viewerId);
  const {
    meshPolygonsRemoteVertexAttributeRange,
    meshPolygonsRemoteVertexAttributeColorMap,
    meshPolygonsRemoteVertexAttributeNoDataColor,
  } = useRemoteMeshPolygonsVertexAttributeConfigValues(viewerId);
  const { mutateMeshPolygonsRemoteVertexStyle, setMeshPolygonsRemoteVertexAttributeStoredConfig } =
    useRemoteMeshPolygonsVertexAttributeConfigWriter(viewerId);
  function meshPolygonsRemoteVertexAttributeTimeStep(
    meshId: MeshId,
  ): AttributeTimeStep | undefined {
    return attributeTimeStep(
      meshId,
      attributeNamesSchema.$id,
      meshPolygonsRemoteVertexAttribute(meshId).name,
    );
  }
  async function setMeshPolygonsRemoteVertexAttribute(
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
    await mutateMeshPolygonsRemoteVertexStyle(meshId, { name, item });
    await setMeshPolygonsRemoteVertexAttributeStoredConfig(meshId, name, item, {
      minimum,
      maximum,
      colorMap,
      no_data_color,
    });
    const points = [...getRGBPointsFromPreset(colorMap)];
    const schema = meshPolygonsVertexAttributeSchemas.attribute;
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
  async function applyVertexAttribute(meshId: MeshId): Promise<unknown> {
    const name = meshPolygonsRemoteVertexAttributeName(meshId);
    const item = meshPolygonsRemoteVertexAttributeItem(meshId);
    const storedConfig = meshPolygonsRemoteVertexAttributeStoredConfig(meshId, name, item);
    const attribute = {
      name,
      item,
      minimum: storedConfig.minimum,
      maximum: storedConfig.maximum,
      colorMap: storedConfig.colorMap,
      no_data_color: storedConfig.no_data_color,
    };
    if (isAttributeValid(attribute)) {
      const result = await setMeshPolygonsRemoteVertexAttribute(meshId, attribute);
      return result;
    }
    return undefined;
  }
  async function setMeshPolygonsRemoteVertexAttributeName(
    meshId: MeshId,
    name: AttributeName,
  ): Promise<unknown> {
    const item = meshPolygonsRemoteVertexAttributeLastItem(meshId, name);
    await mutateMeshPolygonsRemoteVertexStyle(meshId, { name, item });
    return applyVertexAttribute(meshId);
  }
  async function setMeshPolygonsRemoteVertexAttributeItem(
    meshId: MeshId,
    item: AttributeItem,
  ): Promise<unknown> {
    await mutateMeshPolygonsRemoteVertexStyle(meshId, { item });
    return applyVertexAttribute(meshId);
  }
  async function setMeshPolygonsRemoteVertexAttributeTimeStep(
    meshId: MeshId,
    timeStep: AttributeTimeStep,
  ): Promise<unknown> {
    const name = meshPolygonsRemoteVertexAttributeName(meshId);
    if (name === undefined) {
      return undefined;
    }
    await setAttributeTimeStep(meshId, attributeNamesSchema.$id, name, timeStep);
    return applyVertexAttribute(meshId);
  }
  async function setMeshPolygonsRemoteVertexAttributeRange(
    meshId: MeshId,
    minimum: AttributeRangeMinimum,
    maximum: AttributeRangeMaximum,
  ): Promise<unknown> {
    const name = meshPolygonsRemoteVertexAttributeName(meshId);
    const item = meshPolygonsRemoteVertexAttributeItem(meshId);
    await setMeshPolygonsRemoteVertexAttributeStoredConfig(meshId, name, item, {
      minimum,
      maximum,
    });
    return applyVertexAttribute(meshId);
  }
  async function setMeshPolygonsRemoteVertexAttributeColorMap(
    meshId: MeshId,
    colorMap: AttributeColorMap,
  ): Promise<unknown> {
    const name = meshPolygonsRemoteVertexAttributeName(meshId);
    const item = meshPolygonsRemoteVertexAttributeItem(meshId);
    await setMeshPolygonsRemoteVertexAttributeStoredConfig(meshId, name, item, {
      colorMap,
    });
    return applyVertexAttribute(meshId);
  }
  async function setMeshPolygonsRemoteVertexAttributeNoDataColor(
    meshId: MeshId,
    no_data_color: ColorRGBA,
  ): Promise<unknown> {
    const name = meshPolygonsRemoteVertexAttributeName(meshId);
    const item = meshPolygonsRemoteVertexAttributeItem(meshId);
    const storedConfig = meshPolygonsRemoteVertexAttributeStoredConfig(meshId, name, item);
    await setMeshPolygonsRemoteVertexAttributeStoredConfig(meshId, name, item, {
      ...storedConfig,
      no_data_color,
    });
    return applyVertexAttribute(meshId);
  }
  return {
    meshPolygonsRemoteVertexAttributeName,
    meshPolygonsRemoteVertexAttributeTimeStep,
    setMeshPolygonsRemoteVertexAttributeTimeStep,
    meshPolygonsRemoteVertexAttributeItem,
    meshPolygonsRemoteVertexAttributeRange,
    meshPolygonsRemoteVertexAttributeColorMap,
    meshPolygonsRemoteVertexAttributeStoredConfig,
    setMeshPolygonsRemoteVertexAttribute,
    setMeshPolygonsRemoteVertexAttributeName,
    setMeshPolygonsRemoteVertexAttributeItem,
    setMeshPolygonsRemoteVertexAttributeRange,
    setMeshPolygonsRemoteVertexAttributeColorMap,
    meshPolygonsRemoteVertexAttributeNoDataColor,
    setMeshPolygonsRemoteVertexAttributeNoDataColor,
  };
}
export { useRemoteMeshPolygonsVertexAttributeStyle };
