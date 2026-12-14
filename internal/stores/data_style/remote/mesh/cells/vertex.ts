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
  useRemoteMeshCellsVertexAttributeConfig,
  useRemoteMeshCellsVertexAttributeConfigValues,
  useRemoteMeshCellsVertexAttributeConfigWriter,
} from "./vertex_config";
import type { UseMeshCellsVertexAttributeStyleReturn } from "./vertex_attribute";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { useLightRestyle } from "@ogw_internal/stores/data_style/light/restyle";
import { useRemoteAttributeTimeStepStyle } from "@ogw_internal/stores/data_style/remote/time_step";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const attributeNamesSchema = back_schemas.opengeodeweb_back.vertex_attribute_names;
const meshCellsVertexAttributeSchemas =
  viewer_schemas.opengeodeweb_viewer.mesh.cells.attribute.vertex;

// oxlint-disable-next-line max-lines-per-function
function useRemoteMeshCellsVertexAttributeStyle(
  viewerId: ViewerId,
): UseMeshCellsVertexAttributeStyleReturn {
  const { attributeTimeStep, setAttributeTimeStep, seriesArrayName } =
    useRemoteAttributeTimeStepStyle(viewerId);
  const viewerStore = useViewerStore();
  const { restyleLightItem } = useLightRestyle(viewerId);
  const {
    meshCellsRemoteVertexAttribute,
    meshCellsRemoteVertexAttributeName,
    meshCellsRemoteVertexAttributeLastItem,
    meshCellsRemoteVertexAttributeItem,
    meshCellsRemoteVertexAttributeStoredConfig,
  } = useRemoteMeshCellsVertexAttributeConfig(viewerId);
  const {
    meshCellsRemoteVertexAttributeRange,
    meshCellsRemoteVertexAttributeColorMap,
    meshCellsRemoteVertexAttributeNoDataColor,
  } = useRemoteMeshCellsVertexAttributeConfigValues(viewerId);
  const { mutateMeshCellsRemoteVertexStyle, setMeshCellsRemoteVertexAttributeStoredConfig } =
    useRemoteMeshCellsVertexAttributeConfigWriter(viewerId);
  function meshCellsRemoteVertexAttributeTimeStep(meshId: MeshId): AttributeTimeStep | undefined {
    return attributeTimeStep(
      meshId,
      attributeNamesSchema.$id,
      meshCellsRemoteVertexAttribute(meshId).name,
    );
  }
  async function setMeshCellsRemoteVertexAttribute(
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
    await mutateMeshCellsRemoteVertexStyle(meshId, {
      name,
      item,
    });
    await setMeshCellsRemoteVertexAttributeStoredConfig(meshId, name, item, {
      minimum,
      maximum,
      colorMap,
      no_data_color,
    });
    const points = [...getRGBPointsFromPreset(colorMap)];
    const schema = meshCellsVertexAttributeSchemas.attribute;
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
    const name = meshCellsRemoteVertexAttributeName(meshId);
    const item = meshCellsRemoteVertexAttributeItem(meshId);
    const storedConfig = meshCellsRemoteVertexAttributeStoredConfig(meshId, name, item);
    const attribute = {
      name,
      item,
      minimum: storedConfig.minimum,
      maximum: storedConfig.maximum,
      colorMap: storedConfig.colorMap,
      no_data_color: storedConfig.no_data_color,
    };
    if (isAttributeValid(attribute)) {
      const result = await setMeshCellsRemoteVertexAttribute(meshId, attribute);
      return result;
    }
    return undefined;
  }
  async function setMeshCellsRemoteVertexAttributeName(
    meshId: MeshId,
    name: AttributeName,
  ): Promise<unknown> {
    const item = meshCellsRemoteVertexAttributeLastItem(meshId, name);
    await mutateMeshCellsRemoteVertexStyle(meshId, {
      name,
      item,
    });
    return applyVertexAttribute(meshId);
  }
  async function setMeshCellsRemoteVertexAttributeItem(
    meshId: MeshId,
    item: AttributeItem,
  ): Promise<unknown> {
    await mutateMeshCellsRemoteVertexStyle(meshId, {
      item,
    });
    return applyVertexAttribute(meshId);
  }
  async function setMeshCellsRemoteVertexAttributeTimeStep(
    meshId: MeshId,
    timeStep: AttributeTimeStep,
  ): Promise<unknown> {
    const name = meshCellsRemoteVertexAttributeName(meshId);
    if (name === undefined) {
      return undefined;
    }
    await setAttributeTimeStep(meshId, attributeNamesSchema.$id, name, timeStep);
    return applyVertexAttribute(meshId);
  }
  async function setMeshCellsRemoteVertexAttributeRange(
    meshId: MeshId,
    minimum: AttributeRangeMinimum,
    maximum: AttributeRangeMaximum,
  ): Promise<unknown> {
    const name = meshCellsRemoteVertexAttributeName(meshId);
    const item = meshCellsRemoteVertexAttributeItem(meshId);
    await setMeshCellsRemoteVertexAttributeStoredConfig(meshId, name, item, {
      minimum,
      maximum,
    });
    return applyVertexAttribute(meshId);
  }
  async function setMeshCellsRemoteVertexAttributeColorMap(
    meshId: MeshId,
    colorMap: AttributeColorMap,
  ): Promise<unknown> {
    const name = meshCellsRemoteVertexAttributeName(meshId);
    const item = meshCellsRemoteVertexAttributeItem(meshId);
    await setMeshCellsRemoteVertexAttributeStoredConfig(meshId, name, item, {
      colorMap,
    });
    return applyVertexAttribute(meshId);
  }
  async function setMeshCellsRemoteVertexAttributeNoDataColor(
    meshId: MeshId,
    no_data_color: ColorRGBA,
  ): Promise<unknown> {
    const name = meshCellsRemoteVertexAttributeName(meshId);
    const item = meshCellsRemoteVertexAttributeItem(meshId);
    const storedConfig = meshCellsRemoteVertexAttributeStoredConfig(meshId, name, item);
    await setMeshCellsRemoteVertexAttributeStoredConfig(meshId, name, item, {
      ...storedConfig,
      no_data_color,
    });
    return applyVertexAttribute(meshId);
  }
  return {
    meshCellsRemoteVertexAttributeName,
    meshCellsRemoteVertexAttributeTimeStep,
    setMeshCellsRemoteVertexAttributeTimeStep,
    meshCellsRemoteVertexAttributeItem,
    meshCellsRemoteVertexAttributeRange,
    meshCellsRemoteVertexAttributeColorMap,
    meshCellsRemoteVertexAttributeStoredConfig,
    setMeshCellsRemoteVertexAttribute,
    setMeshCellsRemoteVertexAttributeName,
    setMeshCellsRemoteVertexAttributeItem,
    setMeshCellsRemoteVertexAttributeRange,
    setMeshCellsRemoteVertexAttributeColorMap,
    meshCellsRemoteVertexAttributeNoDataColor,
    setMeshCellsRemoteVertexAttributeNoDataColor,
  };
}
export { useRemoteMeshCellsVertexAttributeStyle };
