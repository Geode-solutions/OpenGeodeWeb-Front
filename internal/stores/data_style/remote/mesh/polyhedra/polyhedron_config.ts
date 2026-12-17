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

interface UseMeshPolyhedraPolyhedronAttributeConfigReturn {
  meshPolyhedraRemotePolyhedronAttribute: (meshId: MeshId) => AttributeState;
  meshPolyhedraRemotePolyhedronAttributeName: (meshId: MeshId) => AttributeName | undefined;
  meshPolyhedraRemotePolyhedronAttributeLastItem: (
    meshId: MeshId,
    name: AttributeName | undefined,
  ) => AttributeItem;
  meshPolyhedraRemotePolyhedronAttributeItem: (meshId: MeshId) => AttributeItem;
  meshPolyhedraRemotePolyhedronAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ) => AttributeStoredConfig;
}

interface UseMeshPolyhedraPolyhedronAttributeConfigWriterReturn {
  mutateMeshPolyhedraRemotePolyhedronStyle: (
    meshId: MeshId,
    values: StyleValues,
  ) => Promise<MeshId>;
  setMeshPolyhedraRemotePolyhedronAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
    config: Partial<AttributeStoredConfig>,
  ) => Promise<MeshId>;
}

function useRemoteMeshPolyhedraPolyhedronAttributeConfig(
  viewerId: ViewerId,
): UseMeshPolyhedraPolyhedronAttributeConfigReturn {
  const meshPolyhedraCommonStyle = useRemoteMeshPolyhedraCommonStyle(viewerId);
  function meshPolyhedraRemotePolyhedronAttribute(meshId: MeshId): AttributeState {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.polyhedron shape is defined by the data style schema.
    return meshPolyhedraCommonStyle.meshPolyhedraRemoteColoring(meshId)
      .polyhedron as AttributeState;
  }
  function meshPolyhedraRemotePolyhedronAttributeStoredConfig(
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ): AttributeStoredConfig {
    const { storedConfigs } = meshPolyhedraRemotePolyhedronAttribute(meshId);
    const nameConfig = name === undefined ? undefined : storedConfigs?.[name];
    const itemConfig = nameConfig?.[item];
    if (itemConfig !== undefined) {
      return itemConfig;
    }
    return defaultAttributeStoredConfig();
  }
  function meshPolyhedraRemotePolyhedronAttributeName(meshId: MeshId): AttributeName | undefined {
    return meshPolyhedraRemotePolyhedronAttribute(meshId).name;
  }
  function meshPolyhedraRemotePolyhedronAttributeLastItem(
    meshId: MeshId,
    name: AttributeName | undefined,
  ): AttributeItem {
    const { storedConfigs } = meshPolyhedraRemotePolyhedronAttribute(meshId);
    const nameConfig = name === undefined ? undefined : storedConfigs?.[name];
    if (nameConfig !== undefined) {
      return nameConfig.lastItem;
    }
    return 0;
  }
  function meshPolyhedraRemotePolyhedronAttributeItem(meshId: MeshId): AttributeItem {
    const { item, name } = meshPolyhedraRemotePolyhedronAttribute(meshId);
    return item ?? meshPolyhedraRemotePolyhedronAttributeLastItem(meshId, name);
  }
  return {
    meshPolyhedraRemotePolyhedronAttribute,
    meshPolyhedraRemotePolyhedronAttributeName,
    meshPolyhedraRemotePolyhedronAttributeLastItem,
    meshPolyhedraRemotePolyhedronAttributeItem,
    meshPolyhedraRemotePolyhedronAttributeStoredConfig,
  };
}

interface UseMeshPolyhedraPolyhedronAttributeConfigValuesReturn {
  meshPolyhedraRemotePolyhedronAttributeRange: (meshId: MeshId) => AttributeRange;
  meshPolyhedraRemotePolyhedronAttributeColorMap: (meshId: MeshId) => AttributeColorMap | undefined;
  meshPolyhedraRemotePolyhedronAttributeNoDataColor: (meshId: MeshId) => ColorRGBA;
}

function useRemoteMeshPolyhedraPolyhedronAttributeConfigValues(
  viewerId: ViewerId,
): UseMeshPolyhedraPolyhedronAttributeConfigValuesReturn {
  const {
    meshPolyhedraRemotePolyhedronAttributeName,
    meshPolyhedraRemotePolyhedronAttributeItem,
    meshPolyhedraRemotePolyhedronAttributeStoredConfig,
  } = useRemoteMeshPolyhedraPolyhedronAttributeConfig(viewerId);
  function meshPolyhedraRemotePolyhedronAttributeRange(meshId: MeshId): AttributeRange {
    const name = meshPolyhedraRemotePolyhedronAttributeName(meshId);
    const item = meshPolyhedraRemotePolyhedronAttributeItem(meshId);
    const storedConfig = meshPolyhedraRemotePolyhedronAttributeStoredConfig(meshId, name, item);
    return [storedConfig.minimum, storedConfig.maximum];
  }
  function meshPolyhedraRemotePolyhedronAttributeColorMap(
    meshId: MeshId,
  ): AttributeColorMap | undefined {
    const name = meshPolyhedraRemotePolyhedronAttributeName(meshId);
    const item = meshPolyhedraRemotePolyhedronAttributeItem(meshId);
    const storedConfig = meshPolyhedraRemotePolyhedronAttributeStoredConfig(meshId, name, item);
    return storedConfig.colorMap;
  }
  function meshPolyhedraRemotePolyhedronAttributeNoDataColor(meshId: MeshId): ColorRGBA {
    const name = meshPolyhedraRemotePolyhedronAttributeName(meshId);
    const item = meshPolyhedraRemotePolyhedronAttributeItem(meshId);
    const storedConfig = meshPolyhedraRemotePolyhedronAttributeStoredConfig(meshId, name, item);
    return storedConfig.no_data_color;
  }
  return {
    meshPolyhedraRemotePolyhedronAttributeRange,
    meshPolyhedraRemotePolyhedronAttributeColorMap,
    meshPolyhedraRemotePolyhedronAttributeNoDataColor,
  };
}

function useRemoteMeshPolyhedraPolyhedronAttributeConfigWriter(
  viewerId: ViewerId,
): UseMeshPolyhedraPolyhedronAttributeConfigWriterReturn {
  const meshPolyhedraCommonStyle = useRemoteMeshPolyhedraCommonStyle(viewerId);
  async function mutateMeshPolyhedraRemotePolyhedronStyle(
    meshId: MeshId,
    values: StyleValues,
  ): Promise<MeshId> {
    const result = await meshPolyhedraCommonStyle.mutateMeshPolyhedraRemoteStyle(meshId, {
      coloring: {
        polyhedron: values,
      },
    });
    return result;
  }
  async function setMeshPolyhedraRemotePolyhedronAttributeStoredConfig(
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
    config: Partial<AttributeStoredConfig>,
  ): Promise<MeshId> {
    const result = await mutateMeshPolyhedraRemotePolyhedronStyle(meshId, {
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
    mutateMeshPolyhedraRemotePolyhedronStyle,
    setMeshPolyhedraRemotePolyhedronAttributeStoredConfig,
  };
}
export {
  useRemoteMeshPolyhedraPolyhedronAttributeConfig,
  useRemoteMeshPolyhedraPolyhedronAttributeConfigValues,
  useRemoteMeshPolyhedraPolyhedronAttributeConfigWriter,
};
