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

interface UseMeshCellsCellAttributeConfigReturn {
  meshCellsRemoteCellAttribute: (meshId: MeshId) => AttributeState;
  meshCellsRemoteCellAttributeName: (meshId: MeshId) => AttributeName | undefined;
  meshCellsRemoteCellAttributeLastItem: (
    meshId: MeshId,
    name: AttributeName | undefined,
  ) => AttributeItem;
  meshCellsRemoteCellAttributeItem: (meshId: MeshId) => AttributeItem;
  meshCellsRemoteCellAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ) => AttributeStoredConfig;
}

interface UseMeshCellsCellAttributeConfigWriterReturn {
  mutateMeshCellsRemoteCellStyle: (meshId: MeshId, values: StyleValues) => Promise<MeshId>;
  setMeshCellsRemoteCellAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
    config: Partial<AttributeStoredConfig>,
  ) => Promise<MeshId>;
}

function useRemoteMeshCellsCellAttributeConfig(
  viewerId: ViewerId,
): UseMeshCellsCellAttributeConfigReturn {
  const meshCellsCommonStyle = useRemoteMeshCellsCommonStyle(viewerId);
  function meshCellsRemoteCellAttribute(meshId: MeshId): AttributeState {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.cell shape is defined by the data style schema.
    return meshCellsCommonStyle.meshCellsRemoteColoring(meshId).cell as AttributeState;
  }
  function meshCellsRemoteCellAttributeStoredConfig(
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ): AttributeStoredConfig {
    const { storedConfigs } = meshCellsRemoteCellAttribute(meshId);
    const nameConfig = name === undefined ? undefined : storedConfigs?.[name];
    const itemConfig = nameConfig?.[item];
    if (itemConfig !== undefined) {
      return itemConfig;
    }
    return defaultAttributeStoredConfig();
  }
  function meshCellsRemoteCellAttributeName(meshId: MeshId): AttributeName | undefined {
    return meshCellsRemoteCellAttribute(meshId).name;
  }
  function meshCellsRemoteCellAttributeLastItem(
    meshId: MeshId,
    name: AttributeName | undefined,
  ): AttributeItem {
    const { storedConfigs } = meshCellsRemoteCellAttribute(meshId);
    const nameConfig = name === undefined ? undefined : storedConfigs?.[name];
    if (nameConfig !== undefined) {
      return nameConfig.lastItem;
    }
    return 0;
  }
  function meshCellsRemoteCellAttributeItem(meshId: MeshId): AttributeItem {
    const { item, name } = meshCellsRemoteCellAttribute(meshId);
    return item ?? meshCellsRemoteCellAttributeLastItem(meshId, name);
  }
  return {
    meshCellsRemoteCellAttribute,
    meshCellsRemoteCellAttributeName,
    meshCellsRemoteCellAttributeLastItem,
    meshCellsRemoteCellAttributeItem,
    meshCellsRemoteCellAttributeStoredConfig,
  };
}

interface UseMeshCellsCellAttributeConfigValuesReturn {
  meshCellsRemoteCellAttributeRange: (meshId: MeshId) => AttributeRange;
  meshCellsRemoteCellAttributeColorMap: (meshId: MeshId) => AttributeColorMap | undefined;
  meshCellsRemoteCellAttributeNoDataColor: (meshId: MeshId) => ColorRGBA;
}

function useRemoteMeshCellsCellAttributeConfigValues(
  viewerId: ViewerId,
): UseMeshCellsCellAttributeConfigValuesReturn {
  const {
    meshCellsRemoteCellAttributeName,
    meshCellsRemoteCellAttributeItem,
    meshCellsRemoteCellAttributeStoredConfig,
  } = useRemoteMeshCellsCellAttributeConfig(viewerId);
  function meshCellsRemoteCellAttributeRange(meshId: MeshId): AttributeRange {
    const name = meshCellsRemoteCellAttributeName(meshId);
    const item = meshCellsRemoteCellAttributeItem(meshId);
    const storedConfig = meshCellsRemoteCellAttributeStoredConfig(meshId, name, item);
    return [storedConfig.minimum, storedConfig.maximum];
  }
  function meshCellsRemoteCellAttributeColorMap(meshId: MeshId): AttributeColorMap | undefined {
    const name = meshCellsRemoteCellAttributeName(meshId);
    const item = meshCellsRemoteCellAttributeItem(meshId);
    const storedConfig = meshCellsRemoteCellAttributeStoredConfig(meshId, name, item);
    return storedConfig.colorMap;
  }
  function meshCellsRemoteCellAttributeNoDataColor(meshId: MeshId): ColorRGBA {
    const name = meshCellsRemoteCellAttributeName(meshId);
    const item = meshCellsRemoteCellAttributeItem(meshId);
    const storedConfig = meshCellsRemoteCellAttributeStoredConfig(meshId, name, item);
    return storedConfig.no_data_color;
  }
  return {
    meshCellsRemoteCellAttributeRange,
    meshCellsRemoteCellAttributeColorMap,
    meshCellsRemoteCellAttributeNoDataColor,
  };
}

function useRemoteMeshCellsCellAttributeConfigWriter(
  viewerId: ViewerId,
): UseMeshCellsCellAttributeConfigWriterReturn {
  const meshCellsCommonStyle = useRemoteMeshCellsCommonStyle(viewerId);
  async function mutateMeshCellsRemoteCellStyle(
    meshId: MeshId,
    values: StyleValues,
  ): Promise<MeshId> {
    const result = await meshCellsCommonStyle.mutateMeshCellsRemoteStyle(meshId, {
      coloring: {
        cell: values,
      },
    });
    return result;
  }
  async function setMeshCellsRemoteCellAttributeStoredConfig(
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
    config: Partial<AttributeStoredConfig>,
  ): Promise<MeshId> {
    const result = await mutateMeshCellsRemoteCellStyle(meshId, {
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
    mutateMeshCellsRemoteCellStyle,
    setMeshCellsRemoteCellAttributeStoredConfig,
  };
}
export {
  useRemoteMeshCellsCellAttributeConfig,
  useRemoteMeshCellsCellAttributeConfigValues,
  useRemoteMeshCellsCellAttributeConfigWriter,
};
