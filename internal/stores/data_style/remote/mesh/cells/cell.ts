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
  useRemoteMeshCellsCellAttributeConfig,
  useRemoteMeshCellsCellAttributeConfigValues,
  useRemoteMeshCellsCellAttributeConfigWriter,
} from "./cell_config";
import type { UseMeshCellsCellAttributeStyleReturn } from "./cell_attribute";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { useLightRestyle } from "@ogw_internal/stores/data_style/light/restyle";
import { useRemoteAttributeTimeStepStyle } from "@ogw_internal/stores/data_style/remote/time_step";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const attributeNamesSchema = back_schemas.opengeodeweb_back.cell_attribute_names;
const meshCellsCellAttributeSchemas = viewer_schemas.opengeodeweb_viewer.mesh.cells.attribute.cell;

// oxlint-disable-next-line max-lines-per-function
function useRemoteMeshCellsCellAttributeStyle(
  viewerId: ViewerId,
): UseMeshCellsCellAttributeStyleReturn {
  const { attributeTimeStep, setAttributeTimeStep, seriesArrayName } =
    useRemoteAttributeTimeStepStyle(viewerId);
  const viewerStore = useViewerStore();
  const { restyleLightItem } = useLightRestyle(viewerId);
  const {
    meshCellsRemoteCellAttribute,
    meshCellsRemoteCellAttributeName,
    meshCellsRemoteCellAttributeLastItem,
    meshCellsRemoteCellAttributeItem,
    meshCellsRemoteCellAttributeStoredConfig,
  } = useRemoteMeshCellsCellAttributeConfig(viewerId);
  const {
    meshCellsRemoteCellAttributeRange,
    meshCellsRemoteCellAttributeColorMap,
    meshCellsRemoteCellAttributeNoDataColor,
  } = useRemoteMeshCellsCellAttributeConfigValues(viewerId);
  const { mutateMeshCellsRemoteCellStyle, setMeshCellsRemoteCellAttributeStoredConfig } =
    useRemoteMeshCellsCellAttributeConfigWriter(viewerId);
  function meshCellsRemoteCellAttributeTimeStep(meshId: MeshId): AttributeTimeStep | undefined {
    return attributeTimeStep(
      meshId,
      attributeNamesSchema.$id,
      meshCellsRemoteCellAttribute(meshId).name,
    );
  }
  async function setMeshCellsRemoteCellAttribute(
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
    await mutateMeshCellsRemoteCellStyle(meshId, {
      name,
      item,
    });
    await setMeshCellsRemoteCellAttributeStoredConfig(meshId, name, item, {
      minimum,
      maximum,
      colorMap,
      no_data_color,
    });
    const points = [...getRGBPointsFromPreset(colorMap)];
    const schema = meshCellsCellAttributeSchemas.attribute;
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
  async function applyCellAttribute(meshId: MeshId): Promise<unknown> {
    const name = meshCellsRemoteCellAttributeName(meshId);
    const item = meshCellsRemoteCellAttributeItem(meshId);
    const storedConfig = meshCellsRemoteCellAttributeStoredConfig(meshId, name, item);
    const attribute = {
      name,
      item,
      minimum: storedConfig.minimum,
      maximum: storedConfig.maximum,
      colorMap: storedConfig.colorMap,
      no_data_color: storedConfig.no_data_color,
    };
    if (isAttributeValid(attribute)) {
      const result = await setMeshCellsRemoteCellAttribute(meshId, attribute);
      return result;
    }
    return undefined;
  }
  async function setMeshCellsRemoteCellAttributeName(
    meshId: MeshId,
    name: AttributeName,
  ): Promise<unknown> {
    const item = meshCellsRemoteCellAttributeLastItem(meshId, name);
    await mutateMeshCellsRemoteCellStyle(meshId, {
      name,
      item,
    });
    return applyCellAttribute(meshId);
  }
  async function setMeshCellsRemoteCellAttributeItem(
    meshId: MeshId,
    item: AttributeItem,
  ): Promise<unknown> {
    await mutateMeshCellsRemoteCellStyle(meshId, {
      item,
    });
    return applyCellAttribute(meshId);
  }
  async function setMeshCellsRemoteCellAttributeTimeStep(
    meshId: MeshId,
    timeStep: AttributeTimeStep,
  ): Promise<unknown> {
    const name = meshCellsRemoteCellAttributeName(meshId);
    if (name === undefined) {
      return undefined;
    }
    await setAttributeTimeStep(meshId, attributeNamesSchema.$id, name, timeStep);
    return applyCellAttribute(meshId);
  }
  async function setMeshCellsRemoteCellAttributeRange(
    meshId: MeshId,
    minimum: AttributeRangeMinimum,
    maximum: AttributeRangeMaximum,
  ): Promise<unknown> {
    const name = meshCellsRemoteCellAttributeName(meshId);
    const item = meshCellsRemoteCellAttributeItem(meshId);
    await setMeshCellsRemoteCellAttributeStoredConfig(meshId, name, item, {
      minimum,
      maximum,
    });
    return applyCellAttribute(meshId);
  }
  async function setMeshCellsRemoteCellAttributeColorMap(
    meshId: MeshId,
    colorMap: AttributeColorMap,
  ): Promise<unknown> {
    const name = meshCellsRemoteCellAttributeName(meshId);
    const item = meshCellsRemoteCellAttributeItem(meshId);
    await setMeshCellsRemoteCellAttributeStoredConfig(meshId, name, item, {
      colorMap,
    });
    return applyCellAttribute(meshId);
  }
  async function setMeshCellsRemoteCellAttributeNoDataColor(
    meshId: MeshId,
    no_data_color: ColorRGBA,
  ): Promise<unknown> {
    const name = meshCellsRemoteCellAttributeName(meshId);
    const item = meshCellsRemoteCellAttributeItem(meshId);
    const storedConfig = meshCellsRemoteCellAttributeStoredConfig(meshId, name, item);
    await setMeshCellsRemoteCellAttributeStoredConfig(meshId, name, item, {
      ...storedConfig,
      no_data_color,
    });
    return applyCellAttribute(meshId);
  }
  return {
    meshCellsRemoteCellAttributeName,
    meshCellsRemoteCellAttributeTimeStep,
    setMeshCellsRemoteCellAttributeTimeStep,
    meshCellsRemoteCellAttributeItem,
    meshCellsRemoteCellAttributeRange,
    meshCellsRemoteCellAttributeColorMap,
    meshCellsRemoteCellAttributeStoredConfig,
    setMeshCellsRemoteCellAttribute,
    setMeshCellsRemoteCellAttributeName,
    setMeshCellsRemoteCellAttributeItem,
    setMeshCellsRemoteCellAttributeRange,
    setMeshCellsRemoteCellAttributeColorMap,
    meshCellsRemoteCellAttributeNoDataColor,
    setMeshCellsRemoteCellAttributeNoDataColor,
  };
}
export { useRemoteMeshCellsCellAttributeStyle };
