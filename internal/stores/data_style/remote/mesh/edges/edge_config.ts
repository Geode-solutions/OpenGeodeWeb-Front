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

interface UseMeshEdgesEdgeAttributeConfigReturn {
  meshEdgesRemoteEdgeAttribute: (meshId: MeshId) => AttributeState;
  meshEdgesRemoteEdgeAttributeName: (meshId: MeshId) => AttributeName | undefined;
  meshEdgesRemoteEdgeAttributeLastItem: (
    meshId: MeshId,
    name: AttributeName | undefined,
  ) => AttributeItem;
  meshEdgesRemoteEdgeAttributeItem: (meshId: MeshId) => AttributeItem;
  meshEdgesRemoteEdgeAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ) => AttributeStoredConfig;
}

interface UseMeshEdgesEdgeAttributeConfigWriterReturn {
  mutateMeshEdgesRemoteEdgeStyle: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
  setMeshEdgesRemoteEdgeAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
    config: Partial<AttributeStoredConfig>,
  ) => Promise<MeshId>;
}

function useRemoteMeshEdgesEdgeAttributeConfig(
  viewerId: ViewerId,
): UseMeshEdgesEdgeAttributeConfigReturn {
  const meshEdgesCommonStyle = useRemoteMeshEdgesCommonStyle(viewerId);
  function meshEdgesRemoteEdgeAttribute(meshId: MeshId): AttributeState {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.edge shape is defined by the data style schema.
    return meshEdgesCommonStyle.meshEdgesRemoteColoring(meshId).edge as AttributeState;
  }
  function meshEdgesRemoteEdgeAttributeStoredConfig(
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ): AttributeStoredConfig {
    const { storedConfigs } = meshEdgesRemoteEdgeAttribute(meshId);
    const nameConfig = name === undefined ? undefined : storedConfigs?.[name];
    const itemConfig = nameConfig?.[item];
    if (itemConfig !== undefined) {
      return itemConfig;
    }
    return defaultAttributeStoredConfig();
  }
  function meshEdgesRemoteEdgeAttributeName(meshId: MeshId): AttributeName | undefined {
    return meshEdgesRemoteEdgeAttribute(meshId).name;
  }
  function meshEdgesRemoteEdgeAttributeLastItem(
    meshId: MeshId,
    name: AttributeName | undefined,
  ): AttributeItem {
    const { storedConfigs } = meshEdgesRemoteEdgeAttribute(meshId);
    const nameConfig = name === undefined ? undefined : storedConfigs?.[name];
    if (nameConfig !== undefined) {
      return nameConfig.lastItem;
    }
    return 0;
  }
  function meshEdgesRemoteEdgeAttributeItem(meshId: MeshId): AttributeItem {
    const { item, name } = meshEdgesRemoteEdgeAttribute(meshId);
    return item ?? meshEdgesRemoteEdgeAttributeLastItem(meshId, name);
  }
  return {
    meshEdgesRemoteEdgeAttribute,
    meshEdgesRemoteEdgeAttributeName,
    meshEdgesRemoteEdgeAttributeLastItem,
    meshEdgesRemoteEdgeAttributeItem,
    meshEdgesRemoteEdgeAttributeStoredConfig,
  };
}

interface UseMeshEdgesEdgeAttributeConfigValuesReturn {
  meshEdgesRemoteEdgeAttributeRange: (meshId: MeshId) => AttributeRange;
  meshEdgesRemoteEdgeAttributeColorMap: (meshId: MeshId) => AttributeColorMap | undefined;
  meshEdgesRemoteEdgeAttributeNoDataColor: (meshId: MeshId) => ColorRGBA;
}

function useRemoteMeshEdgesEdgeAttributeConfigValues(
  viewerId: ViewerId,
): UseMeshEdgesEdgeAttributeConfigValuesReturn {
  const {
    meshEdgesRemoteEdgeAttributeName,
    meshEdgesRemoteEdgeAttributeItem,
    meshEdgesRemoteEdgeAttributeStoredConfig,
  } = useRemoteMeshEdgesEdgeAttributeConfig(viewerId);
  function meshEdgesRemoteEdgeAttributeRange(meshId: MeshId): AttributeRange {
    const name = meshEdgesRemoteEdgeAttributeName(meshId);
    const item = meshEdgesRemoteEdgeAttributeItem(meshId);
    const storedConfig = meshEdgesRemoteEdgeAttributeStoredConfig(meshId, name, item);
    return [storedConfig.minimum, storedConfig.maximum];
  }
  function meshEdgesRemoteEdgeAttributeColorMap(meshId: MeshId): AttributeColorMap | undefined {
    const name = meshEdgesRemoteEdgeAttributeName(meshId);
    const item = meshEdgesRemoteEdgeAttributeItem(meshId);
    const storedConfig = meshEdgesRemoteEdgeAttributeStoredConfig(meshId, name, item);
    return storedConfig.colorMap;
  }
  function meshEdgesRemoteEdgeAttributeNoDataColor(meshId: MeshId): ColorRGBA {
    const name = meshEdgesRemoteEdgeAttributeName(meshId);
    const item = meshEdgesRemoteEdgeAttributeItem(meshId);
    const storedConfig = meshEdgesRemoteEdgeAttributeStoredConfig(meshId, name, item);
    return storedConfig.no_data_color;
  }
  return {
    meshEdgesRemoteEdgeAttributeRange,
    meshEdgesRemoteEdgeAttributeColorMap,
    meshEdgesRemoteEdgeAttributeNoDataColor,
  };
}

function useRemoteMeshEdgesEdgeAttributeConfigWriter(
  viewerId: ViewerId,
): UseMeshEdgesEdgeAttributeConfigWriterReturn {
  const meshEdgesCommonStyle = useRemoteMeshEdgesCommonStyle(viewerId);
  async function mutateMeshEdgesRemoteEdgeStyle(
    meshId: MeshId,
    values: StyleValues,
  ): Promise<MeshId> {
    const result = await meshEdgesCommonStyle.mutateMeshEdgesRemoteStyle(meshId, {
      coloring: {
        edge: values,
      },
    });
    return result;
  }
  async function setMeshEdgesRemoteEdgeAttributeStoredConfig(
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
    config: Partial<AttributeStoredConfig>,
  ): Promise<MeshId> {
    const result = await mutateMeshEdgesRemoteEdgeStyle(meshId, {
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
    mutateMeshEdgesRemoteEdgeStyle,
    setMeshEdgesRemoteEdgeAttributeStoredConfig,
  };
}
export {
  useRemoteMeshEdgesEdgeAttributeConfig,
  useRemoteMeshEdgesEdgeAttributeConfigValues,
  useRemoteMeshEdgesEdgeAttributeConfigWriter,
};
