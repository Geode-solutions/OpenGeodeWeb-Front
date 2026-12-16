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
  useRemoteMeshPolyhedraPolyhedronAttributeConfig,
  useRemoteMeshPolyhedraPolyhedronAttributeConfigValues,
  useRemoteMeshPolyhedraPolyhedronAttributeConfigWriter,
} from "./polyhedron_config";
import type { UseMeshPolyhedraPolyhedronAttributeStyleReturn } from "./polyhedron_attribute";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { useLightRestyle } from "@ogw_internal/stores/data_style/light/restyle";
import { useRemoteAttributeTimeStepStyle } from "@ogw_internal/stores/data_style/remote/time_step";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const attributeNamesSchema = back_schemas.opengeodeweb_back.polyhedron_attribute_names;
const meshPolyhedraPolyhedronAttributeSchemas =
  viewer_schemas.opengeodeweb_viewer.mesh.polyhedra.attribute.polyhedron;

// oxlint-disable-next-line max-lines-per-function
function useRemoteMeshPolyhedraPolyhedronAttributeStyle(
  viewerId: ViewerId,
): UseMeshPolyhedraPolyhedronAttributeStyleReturn {
  const { attributeTimeStep, setAttributeTimeStep, seriesArrayName } =
    useRemoteAttributeTimeStepStyle(viewerId);
  const viewerStore = useViewerStore();
  const { restyleLightItem } = useLightRestyle(viewerId);
  const {
    meshPolyhedraRemotePolyhedronAttribute,
    meshPolyhedraRemotePolyhedronAttributeName,
    meshPolyhedraRemotePolyhedronAttributeLastItem,
    meshPolyhedraRemotePolyhedronAttributeItem,
    meshPolyhedraRemotePolyhedronAttributeStoredConfig,
  } = useRemoteMeshPolyhedraPolyhedronAttributeConfig(viewerId);
  const {
    meshPolyhedraRemotePolyhedronAttributeRange,
    meshPolyhedraRemotePolyhedronAttributeColorMap,
    meshPolyhedraRemotePolyhedronAttributeNoDataColor,
  } = useRemoteMeshPolyhedraPolyhedronAttributeConfigValues(viewerId);
  const {
    mutateMeshPolyhedraRemotePolyhedronStyle,
    setMeshPolyhedraRemotePolyhedronAttributeStoredConfig,
  } = useRemoteMeshPolyhedraPolyhedronAttributeConfigWriter(viewerId);
  function meshPolyhedraRemotePolyhedronAttributeTimeStep(
    meshId: MeshId,
  ): AttributeTimeStep | undefined {
    return attributeTimeStep(
      meshId,
      attributeNamesSchema.$id,
      meshPolyhedraRemotePolyhedronAttribute(meshId).name,
    );
  }
  async function setMeshPolyhedraRemotePolyhedronAttribute(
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
    await mutateMeshPolyhedraRemotePolyhedronStyle(meshId, { name, item });
    await setMeshPolyhedraRemotePolyhedronAttributeStoredConfig(meshId, name, item, {
      minimum,
      maximum,
      colorMap,
      no_data_color,
    });
    const points = [...getRGBPointsFromPreset(colorMap)];
    const schema = meshPolyhedraPolyhedronAttributeSchemas.attribute;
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
  async function applyPolyhedronAttribute(meshId: MeshId): Promise<unknown> {
    const name = meshPolyhedraRemotePolyhedronAttributeName(meshId);
    const item = meshPolyhedraRemotePolyhedronAttributeItem(meshId);
    const storedConfig = meshPolyhedraRemotePolyhedronAttributeStoredConfig(meshId, name, item);
    const attribute = {
      name,
      item,
      minimum: storedConfig.minimum,
      maximum: storedConfig.maximum,
      colorMap: storedConfig.colorMap,
      no_data_color: storedConfig.no_data_color,
    };
    if (isAttributeValid(attribute)) {
      const result = await setMeshPolyhedraRemotePolyhedronAttribute(meshId, attribute);
      return result;
    }
    return undefined;
  }
  async function setMeshPolyhedraRemotePolyhedronAttributeName(
    meshId: MeshId,
    name: AttributeName,
  ): Promise<unknown> {
    const item = meshPolyhedraRemotePolyhedronAttributeLastItem(meshId, name);
    await mutateMeshPolyhedraRemotePolyhedronStyle(meshId, { name, item });
    return applyPolyhedronAttribute(meshId);
  }
  async function setMeshPolyhedraRemotePolyhedronAttributeItem(
    meshId: MeshId,
    item: AttributeItem,
  ): Promise<unknown> {
    await mutateMeshPolyhedraRemotePolyhedronStyle(meshId, { item });
    return applyPolyhedronAttribute(meshId);
  }
  async function setMeshPolyhedraRemotePolyhedronAttributeTimeStep(
    meshId: MeshId,
    timeStep: AttributeTimeStep,
  ): Promise<unknown> {
    const name = meshPolyhedraRemotePolyhedronAttributeName(meshId);
    if (name === undefined) {
      return undefined;
    }
    await setAttributeTimeStep(meshId, attributeNamesSchema.$id, name, timeStep);
    return applyPolyhedronAttribute(meshId);
  }
  async function setMeshPolyhedraRemotePolyhedronAttributeRange(
    meshId: MeshId,
    minimum: AttributeRangeMinimum,
    maximum: AttributeRangeMaximum,
  ): Promise<unknown> {
    const name = meshPolyhedraRemotePolyhedronAttributeName(meshId);
    const item = meshPolyhedraRemotePolyhedronAttributeItem(meshId);
    await setMeshPolyhedraRemotePolyhedronAttributeStoredConfig(meshId, name, item, {
      minimum,
      maximum,
    });
    return applyPolyhedronAttribute(meshId);
  }
  async function setMeshPolyhedraRemotePolyhedronAttributeColorMap(
    meshId: MeshId,
    colorMap: AttributeColorMap,
  ): Promise<unknown> {
    const name = meshPolyhedraRemotePolyhedronAttributeName(meshId);
    const item = meshPolyhedraRemotePolyhedronAttributeItem(meshId);
    await setMeshPolyhedraRemotePolyhedronAttributeStoredConfig(meshId, name, item, {
      colorMap,
    });
    return applyPolyhedronAttribute(meshId);
  }
  async function setMeshPolyhedraRemotePolyhedronAttributeNoDataColor(
    meshId: MeshId,
    no_data_color: ColorRGBA,
  ): Promise<unknown> {
    const name = meshPolyhedraRemotePolyhedronAttributeName(meshId);
    const item = meshPolyhedraRemotePolyhedronAttributeItem(meshId);
    const storedConfig = meshPolyhedraRemotePolyhedronAttributeStoredConfig(meshId, name, item);
    await setMeshPolyhedraRemotePolyhedronAttributeStoredConfig(meshId, name, item, {
      ...storedConfig,
      no_data_color,
    });
    return applyPolyhedronAttribute(meshId);
  }
  return {
    meshPolyhedraRemotePolyhedronAttributeName,
    meshPolyhedraRemotePolyhedronAttributeTimeStep,
    setMeshPolyhedraRemotePolyhedronAttributeTimeStep,
    meshPolyhedraRemotePolyhedronAttributeItem,
    meshPolyhedraRemotePolyhedronAttributeRange,
    meshPolyhedraRemotePolyhedronAttributeColorMap,
    meshPolyhedraRemotePolyhedronAttributeStoredConfig,
    setMeshPolyhedraRemotePolyhedronAttribute,
    setMeshPolyhedraRemotePolyhedronAttributeName,
    setMeshPolyhedraRemotePolyhedronAttributeItem,
    setMeshPolyhedraRemotePolyhedronAttributeRange,
    setMeshPolyhedraRemotePolyhedronAttributeColorMap,
    meshPolyhedraRemotePolyhedronAttributeNoDataColor,
    setMeshPolyhedraRemotePolyhedronAttributeNoDataColor,
  };
}
export { useRemoteMeshPolyhedraPolyhedronAttributeStyle };
