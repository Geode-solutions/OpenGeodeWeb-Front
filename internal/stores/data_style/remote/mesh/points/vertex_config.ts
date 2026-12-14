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
import { useRemoteMeshPointsCommonStyle } from "./common";

interface UseMeshPointsVertexAttributeConfigReturn {
  meshPointsRemoteVertexAttribute: (meshId: MeshId) => AttributeState;
  meshPointsRemoteVertexAttributeName: (meshId: MeshId) => AttributeName | undefined;
  meshPointsRemoteVertexAttributeLastItem: (
    meshId: MeshId,
    name: AttributeName | undefined,
  ) => AttributeItem;
  meshPointsRemoteVertexAttributeItem: (meshId: MeshId) => AttributeItem;
  meshPointsRemoteVertexAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ) => AttributeStoredConfig;
}

interface UseMeshPointsVertexAttributeConfigWriterReturn {
  mutateMeshPointsRemoteVertexStyle: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
  setMeshPointsRemoteVertexAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
    config: Partial<AttributeStoredConfig>,
  ) => Promise<MeshId>;
}

function useRemoteMeshPointsVertexAttributeConfig(
  viewerId: ViewerId,
): UseMeshPointsVertexAttributeConfigReturn {
  const meshPointsCommonStyle = useRemoteMeshPointsCommonStyle(viewerId);
  function meshPointsRemoteVertexAttribute(meshId: MeshId): AttributeState {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.vertex shape is defined by the data style schema.
    return meshPointsCommonStyle.meshPointsRemoteColoring(meshId).vertex as AttributeState;
  }
  function meshPointsRemoteVertexAttributeStoredConfig(
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ): AttributeStoredConfig {
    const { storedConfigs } = meshPointsRemoteVertexAttribute(meshId);
    const nameConfig = name === undefined ? undefined : storedConfigs?.[name];
    const itemConfig = nameConfig?.[item];
    if (itemConfig !== undefined) {
      return itemConfig;
    }
    return defaultAttributeStoredConfig();
  }
  function meshPointsRemoteVertexAttributeName(meshId: MeshId): AttributeName | undefined {
    return meshPointsRemoteVertexAttribute(meshId).name;
  }
  function meshPointsRemoteVertexAttributeLastItem(
    meshId: MeshId,
    name: AttributeName | undefined,
  ): AttributeItem {
    const { storedConfigs } = meshPointsRemoteVertexAttribute(meshId);
    const nameConfig = name === undefined ? undefined : storedConfigs?.[name];
    if (nameConfig !== undefined) {
      return nameConfig.lastItem;
    }
    return 0;
  }
  function meshPointsRemoteVertexAttributeItem(meshId: MeshId): AttributeItem {
    const { item, name } = meshPointsRemoteVertexAttribute(meshId);
    return item ?? meshPointsRemoteVertexAttributeLastItem(meshId, name);
  }
  return {
    meshPointsRemoteVertexAttribute,
    meshPointsRemoteVertexAttributeName,
    meshPointsRemoteVertexAttributeLastItem,
    meshPointsRemoteVertexAttributeItem,
    meshPointsRemoteVertexAttributeStoredConfig,
  };
}

interface UseMeshPointsVertexAttributeConfigValuesReturn {
  meshPointsRemoteVertexAttributeRange: (meshId: MeshId) => AttributeRange;
  meshPointsRemoteVertexAttributeColorMap: (meshId: MeshId) => AttributeColorMap | undefined;
  meshPointsRemoteVertexAttributeNoDataColor: (meshId: MeshId) => ColorRGBA;
}

function useRemoteMeshPointsVertexAttributeConfigValues(
  viewerId: ViewerId,
): UseMeshPointsVertexAttributeConfigValuesReturn {
  const {
    meshPointsRemoteVertexAttributeName,
    meshPointsRemoteVertexAttributeItem,
    meshPointsRemoteVertexAttributeStoredConfig,
  } = useRemoteMeshPointsVertexAttributeConfig(viewerId);
  function meshPointsRemoteVertexAttributeRange(meshId: MeshId): AttributeRange {
    const name = meshPointsRemoteVertexAttributeName(meshId);
    const item = meshPointsRemoteVertexAttributeItem(meshId);
    const storedConfig = meshPointsRemoteVertexAttributeStoredConfig(meshId, name, item);
    return [storedConfig.minimum, storedConfig.maximum];
  }
  function meshPointsRemoteVertexAttributeColorMap(meshId: MeshId): AttributeColorMap | undefined {
    const name = meshPointsRemoteVertexAttributeName(meshId);
    const item = meshPointsRemoteVertexAttributeItem(meshId);
    const storedConfig = meshPointsRemoteVertexAttributeStoredConfig(meshId, name, item);
    return storedConfig.colorMap;
  }
  function meshPointsRemoteVertexAttributeNoDataColor(meshId: MeshId): ColorRGBA {
    const name = meshPointsRemoteVertexAttributeName(meshId);
    const item = meshPointsRemoteVertexAttributeItem(meshId);
    const storedConfig = meshPointsRemoteVertexAttributeStoredConfig(meshId, name, item);
    return storedConfig.no_data_color;
  }
  return {
    meshPointsRemoteVertexAttributeRange,
    meshPointsRemoteVertexAttributeColorMap,
    meshPointsRemoteVertexAttributeNoDataColor,
  };
}

function useRemoteMeshPointsVertexAttributeConfigWriter(
  viewerId: ViewerId,
): UseMeshPointsVertexAttributeConfigWriterReturn {
  const meshPointsCommonStyle = useRemoteMeshPointsCommonStyle(viewerId);
  async function mutateMeshPointsRemoteVertexStyle(
    meshId: MeshId,
    values: StyleValues,
  ): Promise<MeshId> {
    const result = await meshPointsCommonStyle.mutateMeshPointsRemoteStyle(meshId, {
      coloring: {
        vertex: values,
      },
    });
    return result;
  }
  async function setMeshPointsRemoteVertexAttributeStoredConfig(
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
    config: Partial<AttributeStoredConfig>,
  ): Promise<MeshId> {
    const result = await mutateMeshPointsRemoteVertexStyle(meshId, {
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
    mutateMeshPointsRemoteVertexStyle,
    setMeshPointsRemoteVertexAttributeStoredConfig,
  };
}
export {
  useRemoteMeshPointsVertexAttributeConfig,
  useRemoteMeshPointsVertexAttributeConfigValues,
  useRemoteMeshPointsVertexAttributeConfigWriter,
};
