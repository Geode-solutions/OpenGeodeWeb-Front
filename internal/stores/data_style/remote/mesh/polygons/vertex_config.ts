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

interface UseMeshPolygonsVertexAttributeConfigReturn {
  meshPolygonsRemoteVertexAttribute: (meshId: MeshId) => AttributeState;
  meshPolygonsRemoteVertexAttributeName: (meshId: MeshId) => AttributeName | undefined;
  meshPolygonsRemoteVertexAttributeLastItem: (
    meshId: MeshId,
    name: AttributeName | undefined,
  ) => AttributeItem;
  meshPolygonsRemoteVertexAttributeItem: (meshId: MeshId) => AttributeItem;
  meshPolygonsRemoteVertexAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ) => AttributeStoredConfig;
}

interface UseMeshPolygonsVertexAttributeConfigWriterReturn {
  mutateMeshPolygonsRemoteVertexStyle: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
  setMeshPolygonsRemoteVertexAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
    config: Partial<AttributeStoredConfig>,
  ) => Promise<MeshId>;
}

function useRemoteMeshPolygonsVertexAttributeConfig(
  viewerId: ViewerId,
): UseMeshPolygonsVertexAttributeConfigReturn {
  const meshPolygonsCommonStyle = useRemoteMeshPolygonsCommonStyle(viewerId);
  function meshPolygonsRemoteVertexAttribute(meshId: MeshId): AttributeState {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.vertex shape is defined by the data style schema.
    return meshPolygonsCommonStyle.meshPolygonsRemoteColoring(meshId).vertex as AttributeState;
  }
  function meshPolygonsRemoteVertexAttributeStoredConfig(
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ): AttributeStoredConfig {
    const { storedConfigs } = meshPolygonsRemoteVertexAttribute(meshId);
    const nameConfig = name === undefined ? undefined : storedConfigs?.[name];
    const itemConfig = nameConfig?.[item];
    if (itemConfig !== undefined) {
      return itemConfig;
    }
    return defaultAttributeStoredConfig();
  }
  function meshPolygonsRemoteVertexAttributeName(meshId: MeshId): AttributeName | undefined {
    return meshPolygonsRemoteVertexAttribute(meshId).name;
  }
  function meshPolygonsRemoteVertexAttributeLastItem(
    meshId: MeshId,
    name: AttributeName | undefined,
  ): AttributeItem {
    const { storedConfigs } = meshPolygonsRemoteVertexAttribute(meshId);
    const nameConfig = name === undefined ? undefined : storedConfigs?.[name];
    if (nameConfig !== undefined) {
      return nameConfig.lastItem;
    }
    return 0;
  }
  function meshPolygonsRemoteVertexAttributeItem(meshId: MeshId): AttributeItem {
    const { item, name } = meshPolygonsRemoteVertexAttribute(meshId);
    return item ?? meshPolygonsRemoteVertexAttributeLastItem(meshId, name);
  }
  return {
    meshPolygonsRemoteVertexAttribute,
    meshPolygonsRemoteVertexAttributeName,
    meshPolygonsRemoteVertexAttributeLastItem,
    meshPolygonsRemoteVertexAttributeItem,
    meshPolygonsRemoteVertexAttributeStoredConfig,
  };
}

interface UseMeshPolygonsVertexAttributeConfigValuesReturn {
  meshPolygonsRemoteVertexAttributeRange: (meshId: MeshId) => AttributeRange;
  meshPolygonsRemoteVertexAttributeColorMap: (meshId: MeshId) => AttributeColorMap | undefined;
  meshPolygonsRemoteVertexAttributeNoDataColor: (meshId: MeshId) => ColorRGBA;
}

function useRemoteMeshPolygonsVertexAttributeConfigValues(
  viewerId: ViewerId,
): UseMeshPolygonsVertexAttributeConfigValuesReturn {
  const {
    meshPolygonsRemoteVertexAttributeName,
    meshPolygonsRemoteVertexAttributeItem,
    meshPolygonsRemoteVertexAttributeStoredConfig,
  } = useRemoteMeshPolygonsVertexAttributeConfig(viewerId);
  function meshPolygonsRemoteVertexAttributeRange(meshId: MeshId): AttributeRange {
    const name = meshPolygonsRemoteVertexAttributeName(meshId);
    const item = meshPolygonsRemoteVertexAttributeItem(meshId);
    const storedConfig = meshPolygonsRemoteVertexAttributeStoredConfig(meshId, name, item);
    return [storedConfig.minimum, storedConfig.maximum];
  }
  function meshPolygonsRemoteVertexAttributeColorMap(
    meshId: MeshId,
  ): AttributeColorMap | undefined {
    const name = meshPolygonsRemoteVertexAttributeName(meshId);
    const item = meshPolygonsRemoteVertexAttributeItem(meshId);
    const storedConfig = meshPolygonsRemoteVertexAttributeStoredConfig(meshId, name, item);
    return storedConfig.colorMap;
  }
  function meshPolygonsRemoteVertexAttributeNoDataColor(meshId: MeshId): ColorRGBA {
    const name = meshPolygonsRemoteVertexAttributeName(meshId);
    const item = meshPolygonsRemoteVertexAttributeItem(meshId);
    const storedConfig = meshPolygonsRemoteVertexAttributeStoredConfig(meshId, name, item);
    return storedConfig.no_data_color;
  }
  return {
    meshPolygonsRemoteVertexAttributeRange,
    meshPolygonsRemoteVertexAttributeColorMap,
    meshPolygonsRemoteVertexAttributeNoDataColor,
  };
}

function useRemoteMeshPolygonsVertexAttributeConfigWriter(
  viewerId: ViewerId,
): UseMeshPolygonsVertexAttributeConfigWriterReturn {
  const meshPolygonsCommonStyle = useRemoteMeshPolygonsCommonStyle(viewerId);
  async function mutateMeshPolygonsRemoteVertexStyle(
    meshId: MeshId,
    values: StyleValues,
  ): Promise<MeshId> {
    const result = await meshPolygonsCommonStyle.mutateMeshPolygonsRemoteStyle(meshId, {
      coloring: {
        vertex: values,
      },
    });
    return result;
  }
  async function setMeshPolygonsRemoteVertexAttributeStoredConfig(
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
    config: Partial<AttributeStoredConfig>,
  ): Promise<MeshId> {
    const result = await mutateMeshPolygonsRemoteVertexStyle(meshId, {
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
    mutateMeshPolygonsRemoteVertexStyle,
    setMeshPolygonsRemoteVertexAttributeStoredConfig,
  };
}
export {
  useRemoteMeshPolygonsVertexAttributeConfig,
  useRemoteMeshPolygonsVertexAttributeConfigValues,
  useRemoteMeshPolygonsVertexAttributeConfigWriter,
};
