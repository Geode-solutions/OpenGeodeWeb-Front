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
import { useRemoteMeshCellsCommonStyle } from "./common";

interface UseMeshCellsVertexAttributeConfigReturn {
  meshCellsRemoteVertexAttribute: (meshId: MeshId) => AttributeState;
  meshCellsRemoteVertexAttributeName: (meshId: MeshId) => AttributeName | undefined;
  meshCellsRemoteVertexAttributeLastItem: (
    meshId: MeshId,
    name: AttributeName | undefined,
  ) => AttributeItem;
  meshCellsRemoteVertexAttributeItem: (meshId: MeshId) => AttributeItem;
  meshCellsRemoteVertexAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ) => AttributeStoredConfig;
}

interface UseMeshCellsVertexAttributeConfigWriterReturn {
  mutateMeshCellsRemoteVertexStyle: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
  setMeshCellsRemoteVertexAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
    config: Partial<AttributeStoredConfig>,
  ) => Promise<MeshId>;
}

function useRemoteMeshCellsVertexAttributeConfig(
  viewerId: ViewerId,
): UseMeshCellsVertexAttributeConfigReturn {
  const meshCellsCommonStyle = useRemoteMeshCellsCommonStyle(viewerId);
  function meshCellsRemoteVertexAttribute(meshId: MeshId): AttributeState {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.vertex shape is defined by the data style schema.
    return meshCellsCommonStyle.meshCellsRemoteColoring(meshId).vertex as AttributeState;
  }
  function meshCellsRemoteVertexAttributeStoredConfig(
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ): AttributeStoredConfig {
    const { storedConfigs } = meshCellsRemoteVertexAttribute(meshId);
    const nameConfig = name === undefined ? undefined : storedConfigs?.[name];
    const itemConfig = nameConfig?.[item];
    if (itemConfig !== undefined) {
      return itemConfig;
    }
    return defaultAttributeStoredConfig();
  }
  function meshCellsRemoteVertexAttributeName(meshId: MeshId): AttributeName | undefined {
    return meshCellsRemoteVertexAttribute(meshId).name;
  }
  function meshCellsRemoteVertexAttributeLastItem(
    meshId: MeshId,
    name: AttributeName | undefined,
  ): AttributeItem {
    const { storedConfigs } = meshCellsRemoteVertexAttribute(meshId);
    const nameConfig = name === undefined ? undefined : storedConfigs?.[name];
    if (nameConfig !== undefined) {
      return nameConfig.lastItem;
    }
    return 0;
  }
  function meshCellsRemoteVertexAttributeItem(meshId: MeshId): AttributeItem {
    const { item, name } = meshCellsRemoteVertexAttribute(meshId);
    return item ?? meshCellsRemoteVertexAttributeLastItem(meshId, name);
  }
  return {
    meshCellsRemoteVertexAttribute,
    meshCellsRemoteVertexAttributeName,
    meshCellsRemoteVertexAttributeLastItem,
    meshCellsRemoteVertexAttributeItem,
    meshCellsRemoteVertexAttributeStoredConfig,
  };
}

interface UseMeshCellsVertexAttributeConfigValuesReturn {
  meshCellsRemoteVertexAttributeRange: (meshId: MeshId) => AttributeRange;
  meshCellsRemoteVertexAttributeColorMap: (meshId: MeshId) => AttributeColorMap | undefined;
  meshCellsRemoteVertexAttributeNoDataColor: (meshId: MeshId) => ColorRGBA;
}

function useRemoteMeshCellsVertexAttributeConfigValues(
  viewerId: ViewerId,
): UseMeshCellsVertexAttributeConfigValuesReturn {
  const {
    meshCellsRemoteVertexAttributeName,
    meshCellsRemoteVertexAttributeItem,
    meshCellsRemoteVertexAttributeStoredConfig,
  } = useRemoteMeshCellsVertexAttributeConfig(viewerId);
  function meshCellsRemoteVertexAttributeRange(meshId: MeshId): AttributeRange {
    const name = meshCellsRemoteVertexAttributeName(meshId);
    const item = meshCellsRemoteVertexAttributeItem(meshId);
    const storedConfig = meshCellsRemoteVertexAttributeStoredConfig(meshId, name, item);
    return [storedConfig.minimum, storedConfig.maximum];
  }
  function meshCellsRemoteVertexAttributeColorMap(meshId: MeshId): AttributeColorMap | undefined {
    const name = meshCellsRemoteVertexAttributeName(meshId);
    const item = meshCellsRemoteVertexAttributeItem(meshId);
    const storedConfig = meshCellsRemoteVertexAttributeStoredConfig(meshId, name, item);
    return storedConfig.colorMap;
  }
  function meshCellsRemoteVertexAttributeNoDataColor(meshId: MeshId): ColorRGBA {
    const name = meshCellsRemoteVertexAttributeName(meshId);
    const item = meshCellsRemoteVertexAttributeItem(meshId);
    const storedConfig = meshCellsRemoteVertexAttributeStoredConfig(meshId, name, item);
    return storedConfig.no_data_color;
  }
  return {
    meshCellsRemoteVertexAttributeRange,
    meshCellsRemoteVertexAttributeColorMap,
    meshCellsRemoteVertexAttributeNoDataColor,
  };
}

function useRemoteMeshCellsVertexAttributeConfigWriter(
  viewerId: ViewerId,
): UseMeshCellsVertexAttributeConfigWriterReturn {
  const meshCellsCommonStyle = useRemoteMeshCellsCommonStyle(viewerId);
  async function mutateMeshCellsRemoteVertexStyle(
    meshId: MeshId,
    values: StyleValues,
  ): Promise<MeshId> {
    const result = await meshCellsCommonStyle.mutateMeshCellsRemoteStyle(meshId, {
      coloring: {
        vertex: values,
      },
    });
    return result;
  }
  async function setMeshCellsRemoteVertexAttributeStoredConfig(
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
    config: Partial<AttributeStoredConfig>,
  ): Promise<MeshId> {
    const result = await mutateMeshCellsRemoteVertexStyle(meshId, {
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
    mutateMeshCellsRemoteVertexStyle,
    setMeshCellsRemoteVertexAttributeStoredConfig,
  };
}
export {
  useRemoteMeshCellsVertexAttributeConfig,
  useRemoteMeshCellsVertexAttributeConfigValues,
  useRemoteMeshCellsVertexAttributeConfigWriter,
};
