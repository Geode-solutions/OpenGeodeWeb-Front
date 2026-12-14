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
  useRemoteMeshPolyhedraVertexAttributeConfig,
  useRemoteMeshPolyhedraVertexAttributeConfigValues,
  useRemoteMeshPolyhedraVertexAttributeConfigWriter,
} from "./vertex_config";
import type { UseMeshPolyhedraVertexAttributeStyleReturn } from "./vertex_attribute";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { useLightRestyle } from "@ogw_internal/stores/data_style/light/restyle";
import { useRemoteAttributeTimeStepStyle } from "@ogw_internal/stores/data_style/remote/time_step";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const attributeNamesSchema = back_schemas.opengeodeweb_back.vertex_attribute_names;
const meshPolyhedraVertexAttributeSchemas =
  viewer_schemas.opengeodeweb_viewer.mesh.polyhedra.attribute.vertex;

// oxlint-disable-next-line max-lines-per-function
function useRemoteMeshPolyhedraVertexAttributeStyle(
  viewerId: ViewerId,
): UseMeshPolyhedraVertexAttributeStyleReturn {
  const { attributeTimeStep, setAttributeTimeStep, seriesArrayName } =
    useRemoteAttributeTimeStepStyle(viewerId);
  const viewerStore = useViewerStore();
  const { restyleLightItem } = useLightRestyle(viewerId);
  const {
    meshPolyhedraRemoteVertexAttribute,
    meshPolyhedraRemoteVertexAttributeName,
    meshPolyhedraRemoteVertexAttributeLastItem,
    meshPolyhedraRemoteVertexAttributeItem,
    meshPolyhedraRemoteVertexAttributeStoredConfig,
  } = useRemoteMeshPolyhedraVertexAttributeConfig(viewerId);
  const {
    meshPolyhedraRemoteVertexAttributeRange,
    meshPolyhedraRemoteVertexAttributeColorMap,
    meshPolyhedraRemoteVertexAttributeNoDataColor,
  } = useRemoteMeshPolyhedraVertexAttributeConfigValues(viewerId);
  const {
    mutateMeshPolyhedraRemoteVertexStyle,
    setMeshPolyhedraRemoteVertexAttributeStoredConfig,
  } = useRemoteMeshPolyhedraVertexAttributeConfigWriter(viewerId);
  function meshPolyhedraRemoteVertexAttributeTimeStep(
    meshId: MeshId,
  ): AttributeTimeStep | undefined {
    return attributeTimeStep(
      meshId,
      attributeNamesSchema.$id,
      meshPolyhedraRemoteVertexAttribute(meshId).name,
    );
  }
  async function setMeshPolyhedraRemoteVertexAttribute(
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
    await mutateMeshPolyhedraRemoteVertexStyle(meshId, { name, item });
    await setMeshPolyhedraRemoteVertexAttributeStoredConfig(meshId, name, item, {
      minimum,
      maximum,
      colorMap,
      no_data_color,
    });
    const points = [...getRGBPointsFromPreset(colorMap)];
    const schema = meshPolyhedraVertexAttributeSchemas.attribute;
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
    const name = meshPolyhedraRemoteVertexAttributeName(meshId);
    const item = meshPolyhedraRemoteVertexAttributeItem(meshId);
    const storedConfig = meshPolyhedraRemoteVertexAttributeStoredConfig(meshId, name, item);
    const attribute = {
      name,
      item,
      minimum: storedConfig.minimum,
      maximum: storedConfig.maximum,
      colorMap: storedConfig.colorMap,
      no_data_color: storedConfig.no_data_color,
    };
    if (isAttributeValid(attribute)) {
      const result = await setMeshPolyhedraRemoteVertexAttribute(meshId, attribute);
      return result;
    }
    return undefined;
  }
  async function setMeshPolyhedraRemoteVertexAttributeName(
    meshId: MeshId,
    name: AttributeName,
  ): Promise<unknown> {
    const item = meshPolyhedraRemoteVertexAttributeLastItem(meshId, name);
    await mutateMeshPolyhedraRemoteVertexStyle(meshId, { name, item });
    return applyVertexAttribute(meshId);
  }
  async function setMeshPolyhedraRemoteVertexAttributeItem(
    meshId: MeshId,
    item: AttributeItem,
  ): Promise<unknown> {
    await mutateMeshPolyhedraRemoteVertexStyle(meshId, { item });
    return applyVertexAttribute(meshId);
  }
  async function setMeshPolyhedraRemoteVertexAttributeTimeStep(
    meshId: MeshId,
    timeStep: AttributeTimeStep,
  ): Promise<unknown> {
    const name = meshPolyhedraRemoteVertexAttributeName(meshId);
    if (name === undefined) {
      return undefined;
    }
    await setAttributeTimeStep(meshId, attributeNamesSchema.$id, name, timeStep);
    return applyVertexAttribute(meshId);
  }
  async function setMeshPolyhedraRemoteVertexAttributeRange(
    meshId: MeshId,
    minimum: AttributeRangeMinimum,
    maximum: AttributeRangeMaximum,
  ): Promise<unknown> {
    const name = meshPolyhedraRemoteVertexAttributeName(meshId);
    const item = meshPolyhedraRemoteVertexAttributeItem(meshId);
    await setMeshPolyhedraRemoteVertexAttributeStoredConfig(meshId, name, item, {
      minimum,
      maximum,
    });
    return applyVertexAttribute(meshId);
  }
  async function setMeshPolyhedraRemoteVertexAttributeColorMap(
    meshId: MeshId,
    colorMap: AttributeColorMap,
  ): Promise<unknown> {
    const name = meshPolyhedraRemoteVertexAttributeName(meshId);
    const item = meshPolyhedraRemoteVertexAttributeItem(meshId);
    await setMeshPolyhedraRemoteVertexAttributeStoredConfig(meshId, name, item, {
      colorMap,
    });
    return applyVertexAttribute(meshId);
  }
  async function setMeshPolyhedraRemoteVertexAttributeNoDataColor(
    meshId: MeshId,
    no_data_color: ColorRGBA,
  ): Promise<unknown> {
    const name = meshPolyhedraRemoteVertexAttributeName(meshId);
    const item = meshPolyhedraRemoteVertexAttributeItem(meshId);
    const storedConfig = meshPolyhedraRemoteVertexAttributeStoredConfig(meshId, name, item);
    await setMeshPolyhedraRemoteVertexAttributeStoredConfig(meshId, name, item, {
      ...storedConfig,
      no_data_color,
    });
    return applyVertexAttribute(meshId);
  }
  return {
    meshPolyhedraRemoteVertexAttributeName,
    meshPolyhedraRemoteVertexAttributeTimeStep,
    setMeshPolyhedraRemoteVertexAttributeTimeStep,
    meshPolyhedraRemoteVertexAttributeItem,
    meshPolyhedraRemoteVertexAttributeRange,
    meshPolyhedraRemoteVertexAttributeColorMap,
    meshPolyhedraRemoteVertexAttributeStoredConfig,
    setMeshPolyhedraRemoteVertexAttribute,
    setMeshPolyhedraRemoteVertexAttributeName,
    setMeshPolyhedraRemoteVertexAttributeItem,
    setMeshPolyhedraRemoteVertexAttributeRange,
    setMeshPolyhedraRemoteVertexAttributeColorMap,
    meshPolyhedraRemoteVertexAttributeNoDataColor,
    setMeshPolyhedraRemoteVertexAttributeNoDataColor,
  };
}
export { useRemoteMeshPolyhedraVertexAttributeStyle };
