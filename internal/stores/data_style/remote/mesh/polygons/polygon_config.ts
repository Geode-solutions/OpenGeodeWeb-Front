import type { AttributeColorMap, AttributeRange } from "@ogw_front/types/attribute";
import type {
  AttributeItem,
  AttributeName,
  ColorRGBA,
} from "@geode/opengeodeweb-viewer/schema_types";
import type {
  AttributeState,
  AttributeStoredConfig,
} from "@ogw_internal/stores/data_style/remote/attribute_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { defaultAttributeStoredConfig } from "@ogw_internal/stores/data_style/remote/attribute_default";

// Local imports
import { useRemoteMeshPolygonsCommonStyle } from "./common";

interface UseMeshPolygonsPolygonAttributeConfigReturn {
  meshPolygonsRemotePolygonAttribute: (meshId: MeshId) => AttributeState;
  meshPolygonsRemotePolygonAttributeName: (meshId: MeshId) => AttributeName | undefined;
  meshPolygonsRemotePolygonAttributeLastItem: (
    meshId: MeshId,
    name: AttributeName | undefined,
  ) => AttributeItem;
  meshPolygonsRemotePolygonAttributeItem: (meshId: MeshId) => AttributeItem;
  meshPolygonsRemotePolygonAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ) => AttributeStoredConfig;
}

interface UseMeshPolygonsPolygonAttributeConfigWriterReturn {
  mutateMeshPolygonsRemotePolygonStyle: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
  setMeshPolygonsRemotePolygonAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
    config: Partial<AttributeStoredConfig>,
  ) => Promise<MeshId>;
}

function useRemoteMeshPolygonsPolygonAttributeConfig(
  viewerId: ViewerId,
): UseMeshPolygonsPolygonAttributeConfigReturn {
  const meshPolygonsCommonStyle = useRemoteMeshPolygonsCommonStyle(viewerId);
  function meshPolygonsRemotePolygonAttribute(meshId: MeshId): AttributeState {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.polygon shape is defined by the data style schema.
    return meshPolygonsCommonStyle.meshPolygonsRemoteColoring(meshId).polygon as AttributeState;
  }
  function meshPolygonsRemotePolygonAttributeStoredConfig(
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ): AttributeStoredConfig {
    const { storedConfigs } = meshPolygonsRemotePolygonAttribute(meshId);
    const nameConfig = name === undefined ? undefined : storedConfigs?.[name];
    const itemConfig = nameConfig?.[item];
    if (itemConfig !== undefined) {
      return itemConfig;
    }
    return defaultAttributeStoredConfig();
  }
  function meshPolygonsRemotePolygonAttributeName(meshId: MeshId): AttributeName | undefined {
    return meshPolygonsRemotePolygonAttribute(meshId).name;
  }
  function meshPolygonsRemotePolygonAttributeLastItem(
    meshId: MeshId,
    name: AttributeName | undefined,
  ): AttributeItem {
    const { storedConfigs } = meshPolygonsRemotePolygonAttribute(meshId);
    const nameConfig = name === undefined ? undefined : storedConfigs?.[name];
    if (nameConfig !== undefined) {
      return nameConfig.lastItem;
    }
    return 0;
  }
  function meshPolygonsRemotePolygonAttributeItem(meshId: MeshId): AttributeItem {
    const { item, name } = meshPolygonsRemotePolygonAttribute(meshId);
    return item ?? meshPolygonsRemotePolygonAttributeLastItem(meshId, name);
  }
  return {
    meshPolygonsRemotePolygonAttribute,
    meshPolygonsRemotePolygonAttributeName,
    meshPolygonsRemotePolygonAttributeLastItem,
    meshPolygonsRemotePolygonAttributeItem,
    meshPolygonsRemotePolygonAttributeStoredConfig,
  };
}

interface UseMeshPolygonsPolygonAttributeConfigValuesReturn {
  meshPolygonsRemotePolygonAttributeRange: (meshId: MeshId) => AttributeRange;
  meshPolygonsRemotePolygonAttributeColorMap: (meshId: MeshId) => AttributeColorMap | undefined;
  meshPolygonsRemotePolygonAttributeNoDataColor: (meshId: MeshId) => ColorRGBA;
}

function useRemoteMeshPolygonsPolygonAttributeConfigValues(
  viewerId: ViewerId,
): UseMeshPolygonsPolygonAttributeConfigValuesReturn {
  const {
    meshPolygonsRemotePolygonAttributeName,
    meshPolygonsRemotePolygonAttributeItem,
    meshPolygonsRemotePolygonAttributeStoredConfig,
  } = useRemoteMeshPolygonsPolygonAttributeConfig(viewerId);
  function meshPolygonsRemotePolygonAttributeRange(meshId: MeshId): AttributeRange {
    const name = meshPolygonsRemotePolygonAttributeName(meshId);
    const item = meshPolygonsRemotePolygonAttributeItem(meshId);
    const storedConfig = meshPolygonsRemotePolygonAttributeStoredConfig(meshId, name, item);
    return [storedConfig.minimum, storedConfig.maximum];
  }
  function meshPolygonsRemotePolygonAttributeColorMap(
    meshId: MeshId,
  ): AttributeColorMap | undefined {
    const name = meshPolygonsRemotePolygonAttributeName(meshId);
    const item = meshPolygonsRemotePolygonAttributeItem(meshId);
    const storedConfig = meshPolygonsRemotePolygonAttributeStoredConfig(meshId, name, item);
    return storedConfig.colorMap;
  }
  function meshPolygonsRemotePolygonAttributeNoDataColor(meshId: MeshId): ColorRGBA {
    const name = meshPolygonsRemotePolygonAttributeName(meshId);
    const item = meshPolygonsRemotePolygonAttributeItem(meshId);
    const storedConfig = meshPolygonsRemotePolygonAttributeStoredConfig(meshId, name, item);
    return storedConfig.no_data_color;
  }
  return {
    meshPolygonsRemotePolygonAttributeRange,
    meshPolygonsRemotePolygonAttributeColorMap,
    meshPolygonsRemotePolygonAttributeNoDataColor,
  };
}

function useRemoteMeshPolygonsPolygonAttributeConfigWriter(
  viewerId: ViewerId,
): UseMeshPolygonsPolygonAttributeConfigWriterReturn {
  const meshPolygonsCommonStyle = useRemoteMeshPolygonsCommonStyle(viewerId);
  async function mutateMeshPolygonsRemotePolygonStyle(
    meshId: MeshId,
    values: StyleValues,
  ): Promise<MeshId> {
    const result = await meshPolygonsCommonStyle.mutateMeshPolygonsRemotePolygonStyle(
      meshId,
      values,
    );
    return result;
  }
  async function setMeshPolygonsRemotePolygonAttributeStoredConfig(
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
    config: Partial<AttributeStoredConfig>,
  ): Promise<MeshId> {
    const result = await mutateMeshPolygonsRemotePolygonStyle(meshId, {
      storedConfigs: {
        [name ?? ""]: {
          lastItem: item,
          [item ?? 0]: config,
        },
      },
    });
    return result;
  }
  return {
    mutateMeshPolygonsRemotePolygonStyle,
    setMeshPolygonsRemotePolygonAttributeStoredConfig,
  };
}
export {
  useRemoteMeshPolygonsPolygonAttributeConfig,
  useRemoteMeshPolygonsPolygonAttributeConfigValues,
  useRemoteMeshPolygonsPolygonAttributeConfigWriter,
};
