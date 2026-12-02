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
import { useMeshCellsCommonStyle } from "./common";

interface UseMeshCellsVertexAttributeConfigReturn {
  meshCellsVertexAttribute: (meshId: MeshId) => AttributeState;
  meshCellsVertexAttributeName: (meshId: MeshId) => AttributeName | undefined;
  meshCellsVertexAttributeLastItem: (
    meshId: MeshId,
    name: AttributeName | undefined,
  ) => AttributeItem;
  meshCellsVertexAttributeItem: (meshId: MeshId) => AttributeItem;
  meshCellsVertexAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ) => AttributeStoredConfig;
}

interface UseMeshCellsVertexAttributeConfigWriterReturn {
  mutateMeshCellsVertexStyle: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
  setMeshCellsVertexAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
    config: Partial<AttributeStoredConfig>,
  ) => Promise<MeshId>;
}

function useMeshCellsVertexAttributeConfig(
  viewerId: ViewerId,
): UseMeshCellsVertexAttributeConfigReturn {
  const meshCellsCommonStyle = useMeshCellsCommonStyle(viewerId);
  function meshCellsVertexAttribute(meshId: MeshId): AttributeState {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.vertex shape is defined by the data style schema.
    return meshCellsCommonStyle.meshCellsColoring(meshId).vertex as AttributeState;
  }
  function meshCellsVertexAttributeStoredConfig(
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ): AttributeStoredConfig {
    const { storedConfigs } = meshCellsVertexAttribute(meshId);
    const nameConfig = name === undefined ? undefined : storedConfigs?.[name];
    const itemConfig = nameConfig?.[item];
    if (itemConfig !== undefined) {
      return itemConfig;
    }
    return defaultAttributeStoredConfig();
  }
  function meshCellsVertexAttributeName(meshId: MeshId): AttributeName | undefined {
    return meshCellsVertexAttribute(meshId).name;
  }
  function meshCellsVertexAttributeLastItem(
    meshId: MeshId,
    name: AttributeName | undefined,
  ): AttributeItem {
    const { storedConfigs } = meshCellsVertexAttribute(meshId);
    const nameConfig = name === undefined ? undefined : storedConfigs?.[name];
    if (nameConfig !== undefined) {
      return nameConfig.lastItem;
    }
    return 0;
  }
  function meshCellsVertexAttributeItem(meshId: MeshId): AttributeItem {
    const { item, name } = meshCellsVertexAttribute(meshId);
    return item ?? meshCellsVertexAttributeLastItem(meshId, name);
  }
  return {
    meshCellsVertexAttribute,
    meshCellsVertexAttributeName,
    meshCellsVertexAttributeLastItem,
    meshCellsVertexAttributeItem,
    meshCellsVertexAttributeStoredConfig,
  };
}

interface UseMeshCellsVertexAttributeConfigValuesReturn {
  meshCellsVertexAttributeRange: (meshId: MeshId) => AttributeRange;
  meshCellsVertexAttributeColorMap: (meshId: MeshId) => AttributeColorMap | undefined;
  meshCellsVertexAttributeNoDataColor: (meshId: MeshId) => ColorRGBA;
}

function useMeshCellsVertexAttributeConfigValues(
  viewerId: ViewerId,
): UseMeshCellsVertexAttributeConfigValuesReturn {
  const {
    meshCellsVertexAttributeName,
    meshCellsVertexAttributeItem,
    meshCellsVertexAttributeStoredConfig,
  } = useMeshCellsVertexAttributeConfig(viewerId);
  function meshCellsVertexAttributeRange(meshId: MeshId): AttributeRange {
    const name = meshCellsVertexAttributeName(meshId);
    const item = meshCellsVertexAttributeItem(meshId);
    const storedConfig = meshCellsVertexAttributeStoredConfig(meshId, name, item);
    return [storedConfig.minimum, storedConfig.maximum];
  }
  function meshCellsVertexAttributeColorMap(meshId: MeshId): AttributeColorMap | undefined {
    const name = meshCellsVertexAttributeName(meshId);
    const item = meshCellsVertexAttributeItem(meshId);
    const storedConfig = meshCellsVertexAttributeStoredConfig(meshId, name, item);
    return storedConfig.colorMap;
  }
  function meshCellsVertexAttributeNoDataColor(meshId: MeshId): ColorRGBA {
    const name = meshCellsVertexAttributeName(meshId);
    const item = meshCellsVertexAttributeItem(meshId);
    const storedConfig = meshCellsVertexAttributeStoredConfig(meshId, name, item);
    return storedConfig.no_data_color;
  }
  return {
    meshCellsVertexAttributeRange,
    meshCellsVertexAttributeColorMap,
    meshCellsVertexAttributeNoDataColor,
  };
}

function useMeshCellsVertexAttributeConfigWriter(
  viewerId: ViewerId,
): UseMeshCellsVertexAttributeConfigWriterReturn {
  const meshCellsCommonStyle = useMeshCellsCommonStyle(viewerId);
  async function mutateMeshCellsVertexStyle(meshId: MeshId, values: StyleValues): Promise<MeshId> {
    const result = await meshCellsCommonStyle.mutateMeshCellsStyle(meshId, {
      coloring: {
        vertex: values,
      },
    });
    return result;
  }
  async function setMeshCellsVertexAttributeStoredConfig(
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
    config: Partial<AttributeStoredConfig>,
  ): Promise<MeshId> {
    const result = await mutateMeshCellsVertexStyle(meshId, {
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
    mutateMeshCellsVertexStyle,
    setMeshCellsVertexAttributeStoredConfig,
  };
}
export {
  useMeshCellsVertexAttributeConfig,
  useMeshCellsVertexAttributeConfigValues,
  useMeshCellsVertexAttributeConfigWriter,
};
