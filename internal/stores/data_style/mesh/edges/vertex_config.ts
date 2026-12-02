import type { AttributeColorMap, AttributeRange } from "@ogw_front/types/attribute";
import type {
  AttributeItem,
  AttributeName,
  ColorRGBA,
} from "@geode/opengeodeweb-viewer/schema_types";
import type {
  AttributeState,
  AttributeStoredConfig,
} from "@ogw_internal/stores/data_style/attribute_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { defaultAttributeStoredConfig } from "@ogw_internal/stores/data_style/attribute_default";

// Local imports
import { useMeshEdgesCommonStyle } from "./common";

interface UseMeshEdgesVertexAttributeConfigReturn {
  meshEdgesVertexAttribute: (meshId: MeshId) => AttributeState;
  meshEdgesVertexAttributeName: (meshId: MeshId) => AttributeName | undefined;
  meshEdgesVertexAttributeLastItem: (
    meshId: MeshId,
    name: AttributeName | undefined,
  ) => AttributeItem;
  meshEdgesVertexAttributeItem: (meshId: MeshId) => AttributeItem;
  meshEdgesVertexAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ) => AttributeStoredConfig;
}

interface UseMeshEdgesVertexAttributeConfigWriterReturn {
  mutateMeshEdgesVertexStyle: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
  setMeshEdgesVertexAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
    config: Partial<AttributeStoredConfig>,
  ) => Promise<MeshId>;
}

function useMeshEdgesVertexAttributeConfig(
  viewerId: ViewerId,
): UseMeshEdgesVertexAttributeConfigReturn {
  const meshEdgesCommonStyle = useMeshEdgesCommonStyle(viewerId);
  function meshEdgesVertexAttribute(meshId: MeshId): AttributeState {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.vertex shape is defined by the data style schema.
    return meshEdgesCommonStyle.meshEdgesColoring(meshId).vertex as AttributeState;
  }
  function meshEdgesVertexAttributeStoredConfig(
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ): AttributeStoredConfig {
    const { storedConfigs } = meshEdgesVertexAttribute(meshId);
    const nameConfig = name === undefined ? undefined : storedConfigs?.[name];
    const itemConfig = nameConfig?.[item];
    if (itemConfig !== undefined) {
      return itemConfig;
    }
    return defaultAttributeStoredConfig();
  }
  function meshEdgesVertexAttributeName(meshId: MeshId): AttributeName | undefined {
    return meshEdgesVertexAttribute(meshId).name;
  }
  function meshEdgesVertexAttributeLastItem(
    meshId: MeshId,
    name: AttributeName | undefined,
  ): AttributeItem {
    const { storedConfigs } = meshEdgesVertexAttribute(meshId);
    const nameConfig = name === undefined ? undefined : storedConfigs?.[name];
    if (nameConfig !== undefined) {
      return nameConfig.lastItem;
    }
    return 0;
  }
  function meshEdgesVertexAttributeItem(meshId: MeshId): AttributeItem {
    const { item, name } = meshEdgesVertexAttribute(meshId);
    return item ?? meshEdgesVertexAttributeLastItem(meshId, name);
  }
  return {
    meshEdgesVertexAttribute,
    meshEdgesVertexAttributeName,
    meshEdgesVertexAttributeLastItem,
    meshEdgesVertexAttributeItem,
    meshEdgesVertexAttributeStoredConfig,
  };
}

interface UseMeshEdgesVertexAttributeConfigValuesReturn {
  meshEdgesVertexAttributeRange: (meshId: MeshId) => AttributeRange;
  meshEdgesVertexAttributeColorMap: (meshId: MeshId) => AttributeColorMap | undefined;
  meshEdgesVertexAttributeNoDataColor: (meshId: MeshId) => ColorRGBA;
}

function useMeshEdgesVertexAttributeConfigValues(
  viewerId: ViewerId,
): UseMeshEdgesVertexAttributeConfigValuesReturn {
  const {
    meshEdgesVertexAttributeName,
    meshEdgesVertexAttributeItem,
    meshEdgesVertexAttributeStoredConfig,
  } = useMeshEdgesVertexAttributeConfig(viewerId);
  function meshEdgesVertexAttributeRange(meshId: MeshId): AttributeRange {
    const name = meshEdgesVertexAttributeName(meshId);
    const item = meshEdgesVertexAttributeItem(meshId);
    const storedConfig = meshEdgesVertexAttributeStoredConfig(meshId, name, item);
    return [storedConfig.minimum, storedConfig.maximum];
  }
  function meshEdgesVertexAttributeColorMap(meshId: MeshId): AttributeColorMap | undefined {
    const name = meshEdgesVertexAttributeName(meshId);
    const item = meshEdgesVertexAttributeItem(meshId);
    const storedConfig = meshEdgesVertexAttributeStoredConfig(meshId, name, item);
    return storedConfig.colorMap;
  }
  function meshEdgesVertexAttributeNoDataColor(meshId: MeshId): ColorRGBA {
    const name = meshEdgesVertexAttributeName(meshId);
    const item = meshEdgesVertexAttributeItem(meshId);
    const storedConfig = meshEdgesVertexAttributeStoredConfig(meshId, name, item);
    return storedConfig.no_data_color;
  }
  return {
    meshEdgesVertexAttributeRange,
    meshEdgesVertexAttributeColorMap,
    meshEdgesVertexAttributeNoDataColor,
  };
}

function useMeshEdgesVertexAttributeConfigWriter(
  viewerId: ViewerId,
): UseMeshEdgesVertexAttributeConfigWriterReturn {
  const meshEdgesCommonStyle = useMeshEdgesCommonStyle(viewerId);
  async function mutateMeshEdgesVertexStyle(meshId: MeshId, values: StyleValues): Promise<MeshId> {
    const result = await meshEdgesCommonStyle.mutateMeshEdgesStyle(meshId, {
      coloring: {
        vertex: values,
      },
    });
    return result;
  }
  async function setMeshEdgesVertexAttributeStoredConfig(
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
    config: Partial<AttributeStoredConfig>,
  ): Promise<MeshId> {
    const result = await mutateMeshEdgesVertexStyle(meshId, {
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
    mutateMeshEdgesVertexStyle,
    setMeshEdgesVertexAttributeStoredConfig,
  };
}
export {
  useMeshEdgesVertexAttributeConfig,
  useMeshEdgesVertexAttributeConfigValues,
  useMeshEdgesVertexAttributeConfigWriter,
};
