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
  useRemoteMeshPointsVertexAttributeConfig,
  useRemoteMeshPointsVertexAttributeConfigValues,
  useRemoteMeshPointsVertexAttributeConfigWriter,
} from "./vertex_config";
import type { UseMeshPointsVertexAttributeStyleReturn } from "./vertex_attribute";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { useLightRestyle } from "@ogw_internal/stores/data_style/light/restyle";
import { useRemoteAttributeTimeStepStyle } from "@ogw_internal/stores/data_style/remote/time_step";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const attributeNamesSchema = back_schemas.opengeodeweb_back.vertex_attribute_names;
const meshPointsVertexAttributeSchemas =
  viewer_schemas.opengeodeweb_viewer.mesh.points.attribute.vertex;

// oxlint-disable-next-line max-lines-per-function
function useRemoteMeshPointsVertexAttributeStyle(
  viewerId: ViewerId,
): UseMeshPointsVertexAttributeStyleReturn {
  const { attributeTimeStep, setAttributeTimeStep, seriesArrayName } =
    useRemoteAttributeTimeStepStyle(viewerId);
  const viewerStore = useViewerStore();
  const { restyleLightItem } = useLightRestyle(viewerId);
  const {
    meshPointsRemoteVertexAttribute,
    meshPointsRemoteVertexAttributeName,
    meshPointsRemoteVertexAttributeLastItem,
    meshPointsRemoteVertexAttributeItem,
    meshPointsRemoteVertexAttributeStoredConfig,
  } = useRemoteMeshPointsVertexAttributeConfig(viewerId);
  const {
    meshPointsRemoteVertexAttributeRange,
    meshPointsRemoteVertexAttributeColorMap,
    meshPointsRemoteVertexAttributeNoDataColor,
  } = useRemoteMeshPointsVertexAttributeConfigValues(viewerId);
  const { mutateMeshPointsRemoteVertexStyle, setMeshPointsRemoteVertexAttributeStoredConfig } =
    useRemoteMeshPointsVertexAttributeConfigWriter(viewerId);
  function meshPointsRemoteVertexAttributeTimeStep(meshId: MeshId): AttributeTimeStep | undefined {
    return attributeTimeStep(
      meshId,
      attributeNamesSchema.$id,
      meshPointsRemoteVertexAttribute(meshId).name,
    );
  }
  async function setMeshPointsRemoteVertexAttribute(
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
    await mutateMeshPointsRemoteVertexStyle(meshId, {
      name,
      item,
    });
    await setMeshPointsRemoteVertexAttributeStoredConfig(meshId, name, item, {
      minimum,
      maximum,
      colorMap,
      no_data_color,
    });
    const points = [...getRGBPointsFromPreset(colorMap)];
    const schema = meshPointsVertexAttributeSchemas.attribute;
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
    const result = await viewerStore.request({
      schema,
      params,
    });
    // The light view shows the no-data color of the attribute
    restyleLightItem(meshId);
    return result;
  }
  async function applyVertexAttribute(meshId: MeshId): Promise<unknown> {
    const name = meshPointsRemoteVertexAttributeName(meshId);
    const item = meshPointsRemoteVertexAttributeItem(meshId);
    const storedConfig = meshPointsRemoteVertexAttributeStoredConfig(meshId, name, item);
    const attribute = {
      name,
      item,
      minimum: storedConfig.minimum,
      maximum: storedConfig.maximum,
      colorMap: storedConfig.colorMap,
      no_data_color: storedConfig.no_data_color,
    };
    if (isAttributeValid(attribute)) {
      const result = await setMeshPointsRemoteVertexAttribute(meshId, attribute);
      return result;
    }
    return undefined;
  }
  async function setMeshPointsRemoteVertexAttributeName(
    meshId: MeshId,
    name: AttributeName,
  ): Promise<unknown> {
    const item = meshPointsRemoteVertexAttributeLastItem(meshId, name);
    await mutateMeshPointsRemoteVertexStyle(meshId, {
      name,
      item,
    });
    return applyVertexAttribute(meshId);
  }
  async function setMeshPointsRemoteVertexAttributeItem(
    meshId: MeshId,
    item: AttributeItem,
  ): Promise<unknown> {
    await mutateMeshPointsRemoteVertexStyle(meshId, {
      item,
    });
    return applyVertexAttribute(meshId);
  }
  async function setMeshPointsRemoteVertexAttributeTimeStep(
    meshId: MeshId,
    timeStep: AttributeTimeStep,
  ): Promise<unknown> {
    const name = meshPointsRemoteVertexAttributeName(meshId);
    if (name === undefined) {
      return undefined;
    }
    await setAttributeTimeStep(meshId, attributeNamesSchema.$id, name, timeStep);
    return applyVertexAttribute(meshId);
  }
  async function setMeshPointsRemoteVertexAttributeRange(
    meshId: MeshId,
    minimum: AttributeRangeMinimum,
    maximum: AttributeRangeMaximum,
  ): Promise<unknown> {
    const name = meshPointsRemoteVertexAttributeName(meshId);
    const item = meshPointsRemoteVertexAttributeItem(meshId);
    await setMeshPointsRemoteVertexAttributeStoredConfig(meshId, name, item, {
      minimum,
      maximum,
    });
    return applyVertexAttribute(meshId);
  }
  async function setMeshPointsRemoteVertexAttributeColorMap(
    meshId: MeshId,
    colorMap: AttributeColorMap,
  ): Promise<unknown> {
    const name = meshPointsRemoteVertexAttributeName(meshId);
    const item = meshPointsRemoteVertexAttributeItem(meshId);
    await setMeshPointsRemoteVertexAttributeStoredConfig(meshId, name, item, {
      colorMap,
    });
    return applyVertexAttribute(meshId);
  }
  async function setMeshPointsRemoteVertexAttributeNoDataColor(
    meshId: MeshId,
    no_data_color: ColorRGBA,
  ): Promise<unknown> {
    const name = meshPointsRemoteVertexAttributeName(meshId);
    const item = meshPointsRemoteVertexAttributeItem(meshId);
    const storedConfig = meshPointsRemoteVertexAttributeStoredConfig(meshId, name, item);
    await setMeshPointsRemoteVertexAttributeStoredConfig(meshId, name, item, {
      ...storedConfig,
      no_data_color,
    });
    return applyVertexAttribute(meshId);
  }
  return {
    meshPointsRemoteVertexAttributeName,
    meshPointsRemoteVertexAttributeTimeStep,
    setMeshPointsRemoteVertexAttributeTimeStep,
    meshPointsRemoteVertexAttributeItem,
    meshPointsRemoteVertexAttributeRange,
    meshPointsRemoteVertexAttributeColorMap,
    meshPointsRemoteVertexAttributeStoredConfig,
    setMeshPointsRemoteVertexAttribute,
    setMeshPointsRemoteVertexAttributeName,
    setMeshPointsRemoteVertexAttributeItem,
    setMeshPointsRemoteVertexAttributeRange,
    setMeshPointsRemoteVertexAttributeColorMap,
    meshPointsRemoteVertexAttributeNoDataColor,
    setMeshPointsRemoteVertexAttributeNoDataColor,
  };
}
export { useRemoteMeshPointsVertexAttributeStyle };
