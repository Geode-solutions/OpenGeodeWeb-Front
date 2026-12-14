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
import { useRemoteMeshEdgesCommonStyle } from "./common";

interface UseMeshEdgesVertexAttributeConfigReturn {
  meshEdgesRemoteVertexAttribute: (meshId: MeshId) => AttributeState;
  meshEdgesRemoteVertexAttributeName: (meshId: MeshId) => AttributeName | undefined;
  meshEdgesRemoteVertexAttributeLastItem: (
    meshId: MeshId,
    name: AttributeName | undefined,
  ) => AttributeItem;
  meshEdgesRemoteVertexAttributeItem: (meshId: MeshId) => AttributeItem;
  meshEdgesRemoteVertexAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ) => AttributeStoredConfig;
}

interface UseMeshEdgesVertexAttributeConfigWriterReturn {
  mutateMeshEdgesRemoteVertexStyle: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
  setMeshEdgesRemoteVertexAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
    config: Partial<AttributeStoredConfig>,
  ) => Promise<MeshId>;
}

function useRemoteMeshEdgesVertexAttributeConfig(
  viewerId: ViewerId,
): UseMeshEdgesVertexAttributeConfigReturn {
  const meshEdgesCommonStyle = useRemoteMeshEdgesCommonStyle(viewerId);
  function meshEdgesRemoteVertexAttribute(meshId: MeshId): AttributeState {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.vertex shape is defined by the data style schema.
    return meshEdgesCommonStyle.meshEdgesRemoteColoring(meshId).vertex as AttributeState;
  }
  function meshEdgesRemoteVertexAttributeStoredConfig(
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ): AttributeStoredConfig {
    const { storedConfigs } = meshEdgesRemoteVertexAttribute(meshId);
    const nameConfig = name === undefined ? undefined : storedConfigs?.[name];
    const itemConfig = nameConfig?.[item];
    if (itemConfig !== undefined) {
      return itemConfig;
    }
    return defaultAttributeStoredConfig();
  }
  function meshEdgesRemoteVertexAttributeName(meshId: MeshId): AttributeName | undefined {
    return meshEdgesRemoteVertexAttribute(meshId).name;
  }
  function meshEdgesRemoteVertexAttributeLastItem(
    meshId: MeshId,
    name: AttributeName | undefined,
  ): AttributeItem {
    const { storedConfigs } = meshEdgesRemoteVertexAttribute(meshId);
    const nameConfig = name === undefined ? undefined : storedConfigs?.[name];
    if (nameConfig !== undefined) {
      return nameConfig.lastItem;
    }
    return 0;
  }
  function meshEdgesRemoteVertexAttributeItem(meshId: MeshId): AttributeItem {
    const { item, name } = meshEdgesRemoteVertexAttribute(meshId);
    return item ?? meshEdgesRemoteVertexAttributeLastItem(meshId, name);
  }
  return {
    meshEdgesRemoteVertexAttribute,
    meshEdgesRemoteVertexAttributeName,
    meshEdgesRemoteVertexAttributeLastItem,
    meshEdgesRemoteVertexAttributeItem,
    meshEdgesRemoteVertexAttributeStoredConfig,
  };
}

interface UseMeshEdgesVertexAttributeConfigValuesReturn {
  meshEdgesRemoteVertexAttributeRange: (meshId: MeshId) => AttributeRange;
  meshEdgesRemoteVertexAttributeColorMap: (meshId: MeshId) => AttributeColorMap | undefined;
  meshEdgesRemoteVertexAttributeNoDataColor: (meshId: MeshId) => ColorRGBA;
}

function useRemoteMeshEdgesVertexAttributeConfigValues(
  viewerId: ViewerId,
): UseMeshEdgesVertexAttributeConfigValuesReturn {
  const {
    meshEdgesRemoteVertexAttributeName,
    meshEdgesRemoteVertexAttributeItem,
    meshEdgesRemoteVertexAttributeStoredConfig,
  } = useRemoteMeshEdgesVertexAttributeConfig(viewerId);
  function meshEdgesRemoteVertexAttributeRange(meshId: MeshId): AttributeRange {
    const name = meshEdgesRemoteVertexAttributeName(meshId);
    const item = meshEdgesRemoteVertexAttributeItem(meshId);
    const storedConfig = meshEdgesRemoteVertexAttributeStoredConfig(meshId, name, item);
    return [storedConfig.minimum, storedConfig.maximum];
  }
  function meshEdgesRemoteVertexAttributeColorMap(meshId: MeshId): AttributeColorMap | undefined {
    const name = meshEdgesRemoteVertexAttributeName(meshId);
    const item = meshEdgesRemoteVertexAttributeItem(meshId);
    const storedConfig = meshEdgesRemoteVertexAttributeStoredConfig(meshId, name, item);
    return storedConfig.colorMap;
  }
  function meshEdgesRemoteVertexAttributeNoDataColor(meshId: MeshId): ColorRGBA {
    const name = meshEdgesRemoteVertexAttributeName(meshId);
    const item = meshEdgesRemoteVertexAttributeItem(meshId);
    const storedConfig = meshEdgesRemoteVertexAttributeStoredConfig(meshId, name, item);
    return storedConfig.no_data_color;
  }
  return {
    meshEdgesRemoteVertexAttributeRange,
    meshEdgesRemoteVertexAttributeColorMap,
    meshEdgesRemoteVertexAttributeNoDataColor,
  };
}

function useRemoteMeshEdgesVertexAttributeConfigWriter(
  viewerId: ViewerId,
): UseMeshEdgesVertexAttributeConfigWriterReturn {
  const meshEdgesCommonStyle = useRemoteMeshEdgesCommonStyle(viewerId);
  async function mutateMeshEdgesRemoteVertexStyle(
    meshId: MeshId,
    values: StyleValues,
  ): Promise<MeshId> {
    const result = await meshEdgesCommonStyle.mutateMeshEdgesRemoteStyle(meshId, {
      coloring: {
        vertex: values,
      },
    });
    return result;
  }
  async function setMeshEdgesRemoteVertexAttributeStoredConfig(
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
    config: Partial<AttributeStoredConfig>,
  ): Promise<MeshId> {
    const result = await mutateMeshEdgesRemoteVertexStyle(meshId, {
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
    mutateMeshEdgesRemoteVertexStyle,
    setMeshEdgesRemoteVertexAttributeStoredConfig,
  };
}
export {
  useRemoteMeshEdgesVertexAttributeConfig,
  useRemoteMeshEdgesVertexAttributeConfigValues,
  useRemoteMeshEdgesVertexAttributeConfigWriter,
};
