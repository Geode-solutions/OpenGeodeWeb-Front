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
import { useRemoteMeshPolyhedraCommonStyle } from "./common";

interface UseMeshPolyhedraVertexAttributeConfigReturn {
  meshPolyhedraRemoteVertexAttribute: (meshId: MeshId) => AttributeState;
  meshPolyhedraRemoteVertexAttributeName: (meshId: MeshId) => AttributeName | undefined;
  meshPolyhedraRemoteVertexAttributeLastItem: (
    meshId: MeshId,
    name: AttributeName | undefined,
  ) => AttributeItem;
  meshPolyhedraRemoteVertexAttributeItem: (meshId: MeshId) => AttributeItem;
  meshPolyhedraRemoteVertexAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ) => AttributeStoredConfig;
}

interface UseMeshPolyhedraVertexAttributeConfigWriterReturn {
  mutateMeshPolyhedraRemoteVertexStyle: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
  setMeshPolyhedraRemoteVertexAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
    config: Partial<AttributeStoredConfig>,
  ) => Promise<MeshId>;
}

function useRemoteMeshPolyhedraVertexAttributeConfig(
  viewerId: ViewerId,
): UseMeshPolyhedraVertexAttributeConfigReturn {
  const meshPolyhedraCommonStyle = useRemoteMeshPolyhedraCommonStyle(viewerId);
  function meshPolyhedraRemoteVertexAttribute(meshId: MeshId): AttributeState {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.vertex shape is defined by the data style schema.
    return meshPolyhedraCommonStyle.meshPolyhedraRemoteColoring(meshId).vertex as AttributeState;
  }
  function meshPolyhedraRemoteVertexAttributeStoredConfig(
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ): AttributeStoredConfig {
    const { storedConfigs } = meshPolyhedraRemoteVertexAttribute(meshId);
    const nameConfig = name === undefined ? undefined : storedConfigs?.[name];
    const itemConfig = nameConfig?.[item];
    if (itemConfig !== undefined) {
      return itemConfig;
    }
    return defaultAttributeStoredConfig();
  }
  function meshPolyhedraRemoteVertexAttributeName(meshId: MeshId): AttributeName | undefined {
    return meshPolyhedraRemoteVertexAttribute(meshId).name;
  }
  function meshPolyhedraRemoteVertexAttributeLastItem(
    meshId: MeshId,
    name: AttributeName | undefined,
  ): AttributeItem {
    const { storedConfigs } = meshPolyhedraRemoteVertexAttribute(meshId);
    const nameConfig = name === undefined ? undefined : storedConfigs?.[name];
    if (nameConfig !== undefined) {
      return nameConfig.lastItem;
    }
    return 0;
  }
  function meshPolyhedraRemoteVertexAttributeItem(meshId: MeshId): AttributeItem {
    const { item, name } = meshPolyhedraRemoteVertexAttribute(meshId);
    return item ?? meshPolyhedraRemoteVertexAttributeLastItem(meshId, name);
  }
  return {
    meshPolyhedraRemoteVertexAttribute,
    meshPolyhedraRemoteVertexAttributeName,
    meshPolyhedraRemoteVertexAttributeLastItem,
    meshPolyhedraRemoteVertexAttributeItem,
    meshPolyhedraRemoteVertexAttributeStoredConfig,
  };
}

interface UseMeshPolyhedraVertexAttributeConfigValuesReturn {
  meshPolyhedraRemoteVertexAttributeRange: (meshId: MeshId) => AttributeRange;
  meshPolyhedraRemoteVertexAttributeColorMap: (meshId: MeshId) => AttributeColorMap | undefined;
  meshPolyhedraRemoteVertexAttributeNoDataColor: (meshId: MeshId) => ColorRGBA;
}

function useRemoteMeshPolyhedraVertexAttributeConfigValues(
  viewerId: ViewerId,
): UseMeshPolyhedraVertexAttributeConfigValuesReturn {
  const {
    meshPolyhedraRemoteVertexAttributeName,
    meshPolyhedraRemoteVertexAttributeItem,
    meshPolyhedraRemoteVertexAttributeStoredConfig,
  } = useRemoteMeshPolyhedraVertexAttributeConfig(viewerId);
  function meshPolyhedraRemoteVertexAttributeRange(meshId: MeshId): AttributeRange {
    const name = meshPolyhedraRemoteVertexAttributeName(meshId);
    const item = meshPolyhedraRemoteVertexAttributeItem(meshId);
    const storedConfig = meshPolyhedraRemoteVertexAttributeStoredConfig(meshId, name, item);
    return [storedConfig.minimum, storedConfig.maximum];
  }
  function meshPolyhedraRemoteVertexAttributeColorMap(
    meshId: MeshId,
  ): AttributeColorMap | undefined {
    const name = meshPolyhedraRemoteVertexAttributeName(meshId);
    const item = meshPolyhedraRemoteVertexAttributeItem(meshId);
    const storedConfig = meshPolyhedraRemoteVertexAttributeStoredConfig(meshId, name, item);
    return storedConfig.colorMap;
  }
  function meshPolyhedraRemoteVertexAttributeNoDataColor(meshId: MeshId): ColorRGBA {
    const name = meshPolyhedraRemoteVertexAttributeName(meshId);
    const item = meshPolyhedraRemoteVertexAttributeItem(meshId);
    const storedConfig = meshPolyhedraRemoteVertexAttributeStoredConfig(meshId, name, item);
    return storedConfig.no_data_color;
  }
  return {
    meshPolyhedraRemoteVertexAttributeRange,
    meshPolyhedraRemoteVertexAttributeColorMap,
    meshPolyhedraRemoteVertexAttributeNoDataColor,
  };
}

function useRemoteMeshPolyhedraVertexAttributeConfigWriter(
  viewerId: ViewerId,
): UseMeshPolyhedraVertexAttributeConfigWriterReturn {
  const meshPolyhedraCommonStyle = useRemoteMeshPolyhedraCommonStyle(viewerId);
  async function mutateMeshPolyhedraRemoteVertexStyle(
    meshId: MeshId,
    values: StyleValues,
  ): Promise<MeshId> {
    const result = await meshPolyhedraCommonStyle.mutateMeshPolyhedraRemoteStyle(meshId, {
      coloring: {
        vertex: values,
      },
    });
    return result;
  }
  async function setMeshPolyhedraRemoteVertexAttributeStoredConfig(
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
    config: Partial<AttributeStoredConfig>,
  ): Promise<MeshId> {
    const result = await mutateMeshPolyhedraRemoteVertexStyle(meshId, {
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
    mutateMeshPolyhedraRemoteVertexStyle,
    setMeshPolyhedraRemoteVertexAttributeStoredConfig,
  };
}
export {
  useRemoteMeshPolyhedraVertexAttributeConfig,
  useRemoteMeshPolyhedraVertexAttributeConfigValues,
  useRemoteMeshPolyhedraVertexAttributeConfigWriter,
};
