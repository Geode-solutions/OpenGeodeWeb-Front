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
  useRemoteMeshEdgesEdgeAttributeConfig,
  useRemoteMeshEdgesEdgeAttributeConfigValues,
  useRemoteMeshEdgesEdgeAttributeConfigWriter,
} from "./edge_config";
import type { UseMeshEdgesEdgeAttributeStyleReturn } from "./edge_attribute";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { useLightRestyle } from "@ogw_internal/stores/data_style/light/restyle";
import { useRemoteAttributeTimeStepStyle } from "@ogw_internal/stores/data_style/remote/time_step";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const attributeNamesSchema = back_schemas.opengeodeweb_back.edge_attribute_names;
const meshEdgesEdgeAttributeSchemas = viewer_schemas.opengeodeweb_viewer.mesh.edges.attribute.edge;

// oxlint-disable-next-line max-lines-per-function
function useRemoteMeshEdgesEdgeAttributeStyle(
  viewerId: ViewerId,
): UseMeshEdgesEdgeAttributeStyleReturn {
  const { attributeTimeStep, setAttributeTimeStep, seriesArrayName } =
    useRemoteAttributeTimeStepStyle(viewerId);
  const viewerStore = useViewerStore();
  const { restyleLightItem } = useLightRestyle(viewerId);
  const {
    meshEdgesRemoteEdgeAttribute,
    meshEdgesRemoteEdgeAttributeName,
    meshEdgesRemoteEdgeAttributeLastItem,
    meshEdgesRemoteEdgeAttributeItem,
    meshEdgesRemoteEdgeAttributeStoredConfig,
  } = useRemoteMeshEdgesEdgeAttributeConfig(viewerId);
  const {
    meshEdgesRemoteEdgeAttributeRange,
    meshEdgesRemoteEdgeAttributeColorMap,
    meshEdgesRemoteEdgeAttributeNoDataColor,
  } = useRemoteMeshEdgesEdgeAttributeConfigValues(viewerId);
  const { mutateMeshEdgesRemoteEdgeStyle, setMeshEdgesRemoteEdgeAttributeStoredConfig } =
    useRemoteMeshEdgesEdgeAttributeConfigWriter(viewerId);
  function meshEdgesRemoteEdgeAttributeTimeStep(meshId: MeshId): AttributeTimeStep | undefined {
    return attributeTimeStep(
      meshId,
      attributeNamesSchema.$id,
      meshEdgesRemoteEdgeAttribute(meshId).name,
    );
  }
  async function setMeshEdgesRemoteEdgeAttribute(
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
    await mutateMeshEdgesRemoteEdgeStyle(meshId, {
      name,
      item,
    });
    await setMeshEdgesRemoteEdgeAttributeStoredConfig(meshId, name, item, {
      minimum,
      maximum,
      colorMap,
      no_data_color,
    });
    const points = [...getRGBPointsFromPreset(colorMap)];
    const schema = meshEdgesEdgeAttributeSchemas.attribute;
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
  async function applyEdgeAttribute(meshId: MeshId): Promise<unknown> {
    const name = meshEdgesRemoteEdgeAttributeName(meshId);
    const item = meshEdgesRemoteEdgeAttributeItem(meshId);
    const storedConfig = meshEdgesRemoteEdgeAttributeStoredConfig(meshId, name, item);
    const attribute = {
      name,
      item,
      minimum: storedConfig.minimum,
      maximum: storedConfig.maximum,
      colorMap: storedConfig.colorMap,
      no_data_color: storedConfig.no_data_color,
    };
    if (isAttributeValid(attribute)) {
      const result = await setMeshEdgesRemoteEdgeAttribute(meshId, attribute);
      return result;
    }
    return undefined;
  }
  async function setMeshEdgesRemoteEdgeAttributeName(
    meshId: MeshId,
    name: AttributeName,
  ): Promise<unknown> {
    const item = meshEdgesRemoteEdgeAttributeLastItem(meshId, name);
    await mutateMeshEdgesRemoteEdgeStyle(meshId, {
      name,
      item,
    });
    return applyEdgeAttribute(meshId);
  }
  async function setMeshEdgesRemoteEdgeAttributeItem(
    meshId: MeshId,
    item: AttributeItem,
  ): Promise<unknown> {
    await mutateMeshEdgesRemoteEdgeStyle(meshId, {
      item,
    });
    return applyEdgeAttribute(meshId);
  }
  async function setMeshEdgesRemoteEdgeAttributeTimeStep(
    meshId: MeshId,
    timeStep: AttributeTimeStep,
  ): Promise<unknown> {
    const name = meshEdgesRemoteEdgeAttributeName(meshId);
    if (name === undefined) {
      return undefined;
    }
    await setAttributeTimeStep(meshId, attributeNamesSchema.$id, name, timeStep);
    return applyEdgeAttribute(meshId);
  }
  async function setMeshEdgesRemoteEdgeAttributeRange(
    meshId: MeshId,
    minimum: AttributeRangeMinimum,
    maximum: AttributeRangeMaximum,
  ): Promise<unknown> {
    const name = meshEdgesRemoteEdgeAttributeName(meshId);
    const item = meshEdgesRemoteEdgeAttributeItem(meshId);
    await setMeshEdgesRemoteEdgeAttributeStoredConfig(meshId, name, item, {
      minimum,
      maximum,
    });
    return applyEdgeAttribute(meshId);
  }
  async function setMeshEdgesRemoteEdgeAttributeColorMap(
    meshId: MeshId,
    colorMap: AttributeColorMap,
  ): Promise<unknown> {
    const name = meshEdgesRemoteEdgeAttributeName(meshId);
    const item = meshEdgesRemoteEdgeAttributeItem(meshId);
    await setMeshEdgesRemoteEdgeAttributeStoredConfig(meshId, name, item, {
      colorMap,
    });
    return applyEdgeAttribute(meshId);
  }
  async function setMeshEdgesRemoteEdgeAttributeNoDataColor(
    meshId: MeshId,
    no_data_color: ColorRGBA,
  ): Promise<unknown> {
    const name = meshEdgesRemoteEdgeAttributeName(meshId);
    const item = meshEdgesRemoteEdgeAttributeItem(meshId);
    const storedConfig = meshEdgesRemoteEdgeAttributeStoredConfig(meshId, name, item);
    await setMeshEdgesRemoteEdgeAttributeStoredConfig(meshId, name, item, {
      ...storedConfig,
      no_data_color,
    });
    return applyEdgeAttribute(meshId);
  }
  return {
    meshEdgesRemoteEdgeAttributeName,
    meshEdgesRemoteEdgeAttributeTimeStep,
    setMeshEdgesRemoteEdgeAttributeTimeStep,
    meshEdgesRemoteEdgeAttributeItem,
    meshEdgesRemoteEdgeAttributeRange,
    meshEdgesRemoteEdgeAttributeColorMap,
    meshEdgesRemoteEdgeAttributeStoredConfig,
    setMeshEdgesRemoteEdgeAttribute,
    setMeshEdgesRemoteEdgeAttributeName,
    setMeshEdgesRemoteEdgeAttributeItem,
    setMeshEdgesRemoteEdgeAttributeRange,
    setMeshEdgesRemoteEdgeAttributeColorMap,
    meshEdgesRemoteEdgeAttributeNoDataColor,
    setMeshEdgesRemoteEdgeAttributeNoDataColor,
  };
}
export { useRemoteMeshEdgesEdgeAttributeStyle };
