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
  useRemoteMeshEdgesVertexAttributeConfig,
  useRemoteMeshEdgesVertexAttributeConfigValues,
  useRemoteMeshEdgesVertexAttributeConfigWriter,
} from "./vertex_config";
import type { UseMeshEdgesVertexAttributeStyleReturn } from "./vertex_attribute";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { useLightRestyle } from "@ogw_internal/stores/data_style/light/restyle";
import { useRemoteAttributeTimeStepStyle } from "@ogw_internal/stores/data_style/remote/time_step";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const attributeNamesSchema = back_schemas.opengeodeweb_back.vertex_attribute_names;
const meshEdgesVertexAttributeSchemas =
  viewer_schemas.opengeodeweb_viewer.mesh.edges.attribute.vertex;

// oxlint-disable-next-line max-lines-per-function
function useRemoteMeshEdgesVertexAttributeStyle(
  viewerId: ViewerId,
): UseMeshEdgesVertexAttributeStyleReturn {
  const { attributeTimeStep, setAttributeTimeStep, seriesArrayName } =
    useRemoteAttributeTimeStepStyle(viewerId);
  const viewerStore = useViewerStore();
  const { restyleLightItem } = useLightRestyle(viewerId);
  const {
    meshEdgesRemoteVertexAttribute,
    meshEdgesRemoteVertexAttributeName,
    meshEdgesRemoteVertexAttributeLastItem,
    meshEdgesRemoteVertexAttributeItem,
    meshEdgesRemoteVertexAttributeStoredConfig,
  } = useRemoteMeshEdgesVertexAttributeConfig(viewerId);
  const {
    meshEdgesRemoteVertexAttributeRange,
    meshEdgesRemoteVertexAttributeColorMap,
    meshEdgesRemoteVertexAttributeNoDataColor,
  } = useRemoteMeshEdgesVertexAttributeConfigValues(viewerId);
  const { mutateMeshEdgesRemoteVertexStyle, setMeshEdgesRemoteVertexAttributeStoredConfig } =
    useRemoteMeshEdgesVertexAttributeConfigWriter(viewerId);
  function meshEdgesRemoteVertexAttributeTimeStep(meshId: MeshId): AttributeTimeStep | undefined {
    return attributeTimeStep(
      meshId,
      attributeNamesSchema.$id,
      meshEdgesRemoteVertexAttribute(meshId).name,
    );
  }
  async function setMeshEdgesRemoteVertexAttribute(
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
    await mutateMeshEdgesRemoteVertexStyle(meshId, {
      name,
      item,
    });
    await setMeshEdgesRemoteVertexAttributeStoredConfig(meshId, name, item, {
      minimum,
      maximum,
      colorMap,
      no_data_color,
    });
    const points = [...getRGBPointsFromPreset(colorMap)];
    const schema = meshEdgesVertexAttributeSchemas.attribute;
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
    const name = meshEdgesRemoteVertexAttributeName(meshId);
    const item = meshEdgesRemoteVertexAttributeItem(meshId);
    const storedConfig = meshEdgesRemoteVertexAttributeStoredConfig(meshId, name, item);
    const attribute = {
      name,
      item,
      minimum: storedConfig.minimum,
      maximum: storedConfig.maximum,
      colorMap: storedConfig.colorMap,
      no_data_color: storedConfig.no_data_color,
    };
    if (isAttributeValid(attribute)) {
      const result = await setMeshEdgesRemoteVertexAttribute(meshId, attribute);
      return result;
    }
    return undefined;
  }
  async function setMeshEdgesRemoteVertexAttributeName(
    meshId: MeshId,
    name: AttributeName,
  ): Promise<unknown> {
    const item = meshEdgesRemoteVertexAttributeLastItem(meshId, name);
    await mutateMeshEdgesRemoteVertexStyle(meshId, {
      name,
      item,
    });
    return applyVertexAttribute(meshId);
  }
  async function setMeshEdgesRemoteVertexAttributeItem(
    meshId: MeshId,
    item: AttributeItem,
  ): Promise<unknown> {
    await mutateMeshEdgesRemoteVertexStyle(meshId, {
      item,
    });
    return applyVertexAttribute(meshId);
  }
  async function setMeshEdgesRemoteVertexAttributeTimeStep(
    meshId: MeshId,
    timeStep: AttributeTimeStep,
  ): Promise<unknown> {
    const name = meshEdgesRemoteVertexAttributeName(meshId);
    if (name === undefined) {
      return undefined;
    }
    await setAttributeTimeStep(meshId, attributeNamesSchema.$id, name, timeStep);
    return applyVertexAttribute(meshId);
  }
  async function setMeshEdgesRemoteVertexAttributeRange(
    meshId: MeshId,
    minimum: AttributeRangeMinimum,
    maximum: AttributeRangeMaximum,
  ): Promise<unknown> {
    const name = meshEdgesRemoteVertexAttributeName(meshId);
    const item = meshEdgesRemoteVertexAttributeItem(meshId);
    await setMeshEdgesRemoteVertexAttributeStoredConfig(meshId, name, item, {
      minimum,
      maximum,
    });
    return applyVertexAttribute(meshId);
  }
  async function setMeshEdgesRemoteVertexAttributeColorMap(
    meshId: MeshId,
    colorMap: AttributeColorMap,
  ): Promise<unknown> {
    const name = meshEdgesRemoteVertexAttributeName(meshId);
    const item = meshEdgesRemoteVertexAttributeItem(meshId);
    await setMeshEdgesRemoteVertexAttributeStoredConfig(meshId, name, item, {
      colorMap,
    });
    return applyVertexAttribute(meshId);
  }
  async function setMeshEdgesRemoteVertexAttributeNoDataColor(
    meshId: MeshId,
    no_data_color: ColorRGBA,
  ): Promise<unknown> {
    const name = meshEdgesRemoteVertexAttributeName(meshId);
    const item = meshEdgesRemoteVertexAttributeItem(meshId);
    const storedConfig = meshEdgesRemoteVertexAttributeStoredConfig(meshId, name, item);
    await setMeshEdgesRemoteVertexAttributeStoredConfig(meshId, name, item, {
      ...storedConfig,
      no_data_color,
    });
    return applyVertexAttribute(meshId);
  }
  return {
    meshEdgesRemoteVertexAttributeName,
    meshEdgesRemoteVertexAttributeTimeStep,
    setMeshEdgesRemoteVertexAttributeTimeStep,
    meshEdgesRemoteVertexAttributeItem,
    meshEdgesRemoteVertexAttributeRange,
    meshEdgesRemoteVertexAttributeColorMap,
    meshEdgesRemoteVertexAttributeStoredConfig,
    setMeshEdgesRemoteVertexAttribute,
    setMeshEdgesRemoteVertexAttributeName,
    setMeshEdgesRemoteVertexAttributeItem,
    setMeshEdgesRemoteVertexAttributeRange,
    setMeshEdgesRemoteVertexAttributeColorMap,
    meshEdgesRemoteVertexAttributeNoDataColor,
    setMeshEdgesRemoteVertexAttributeNoDataColor,
  };
}
export { useRemoteMeshEdgesVertexAttributeStyle };
