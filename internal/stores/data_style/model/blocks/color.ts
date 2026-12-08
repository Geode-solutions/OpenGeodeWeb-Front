import type { BlockGeodeId, ModelId } from "@ogw_front/types/identifiers";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { ColoringType } from "@ogw_front/types/attribute";
import type { GeodeId } from "@geode/opengeodeweb-microservice/schema_types";
import type { NonEmptyArray } from "@ogw_front/utils/arrays";
import type { StyleValues } from "@ogw_internal/stores/data_style/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { isAttributeValid } from "@ogw_internal/stores/data_style/attribute_valid";
import { useDataStore } from "@ogw_front/stores/data";
import { useModelBlocksCommonStyle } from "./common";
import { useModelBlocksPolyhedronAttribute } from "./polyhedron";
import { useModelBlocksVertexAttribute } from "./vertex";
import { useModelCommonStyle } from "@ogw_internal/stores/data_style/model/common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const schema = viewer_schemas.opengeodeweb_viewer.model.blocks.color;

export function useModelBlocksColor(viewerId: ViewerId): {
  modelBlockColoring: (modelId: ModelId, block_geode_id?: BlockGeodeId) => StyleValues;
  modelBlockColor: (modelId: ModelId, block_geode_id?: BlockGeodeId) => ColorRGBA | undefined;
  setModelBlocksColor: (
    modelId: ModelId,
    blockGeodeIds: BlockGeodeId[],
    color: ColorRGBA | undefined,
    activeColoring?: ColoringType,
    collectionId?: GeodeId,
  ) => Promise<unknown>;
  modelBlockActiveColoring: (modelId: ModelId, block_geode_id?: BlockGeodeId) => unknown;
  setModelBlocksActiveColoring: (
    modelId: ModelId,
    blockGeodeIds: NonEmptyArray<BlockGeodeId>,
    activeColoring: ColoringType,
    collectionId?: GeodeId,
  ) => Promise<void>;
} {
  const dataStore = useDataStore();
  const modelCommonStyle = useModelCommonStyle(viewerId);
  const modelBlocksCommonStyle = useModelBlocksCommonStyle(viewerId);
  const modelBlocksVertexAttribute = useModelBlocksVertexAttribute(viewerId);
  const modelBlocksPolyhedronAttribute = useModelBlocksPolyhedronAttribute(viewerId);

  function modelBlockColoring(modelId: ModelId, block_geode_id?: BlockGeodeId): StyleValues {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    return modelBlocksCommonStyle.modelBlockStyle(modelId, block_geode_id).coloring as StyleValues;
  }

  function modelBlockColor(modelId: ModelId, block_geode_id?: BlockGeodeId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return modelBlockColoring(modelId, block_geode_id).constant as ColorRGBA | undefined;
  }

  async function setModelBlocksColor(
    modelId: ModelId,
    blockGeodeIds: BlockGeodeId[],
    color: ColorRGBA | undefined,
    activeColoring = "constant",
    collectionId?: GeodeId,
  ): Promise<unknown> {
    const result = await modelCommonStyle.setModelTypeColor(
      modelId,
      blockGeodeIds,
      color,
      schema,
      activeColoring,
      collectionId,
    );
    return result;
  }

  function modelBlockActiveColoring(modelId: ModelId, block_geode_id?: BlockGeodeId): unknown {
    return modelBlockColoring(modelId, block_geode_id).active;
  }

  async function applyVertexColoring(
    modelId: ModelId,
    blockGeodeIds: NonEmptyArray<BlockGeodeId>,
  ): Promise<void> {
    const name = modelBlocksVertexAttribute.modelBlocksVertexAttributeName(
      modelId,
      blockGeodeIds[0],
    );
    const item = modelBlocksVertexAttribute.modelBlocksVertexAttributeItem(
      modelId,
      blockGeodeIds[0],
    );
    const [minimum, maximum] = modelBlocksVertexAttribute.modelBlocksVertexAttributeRange(
      modelId,
      blockGeodeIds[0],
    );
    const colorMap = modelBlocksVertexAttribute.modelBlocksVertexAttributeColorMap(
      modelId,
      blockGeodeIds[0],
    );
    const no_data_color = modelBlocksVertexAttribute.modelBlocksVertexAttributeNoDataColor(
      modelId,
      blockGeodeIds[0],
    );
    const attribute = { name, item, minimum, maximum, colorMap, no_data_color };
    if (isAttributeValid(attribute)) {
      await modelBlocksVertexAttribute.setModelBlocksVertexAttribute(
        modelId,
        blockGeodeIds,
        attribute,
      );
    }
  }

  async function applyPolyhedronColoring(
    modelId: ModelId,
    blockGeodeIds: NonEmptyArray<BlockGeodeId>,
  ): Promise<void> {
    const name = modelBlocksPolyhedronAttribute.modelBlocksPolyhedronAttributeName(
      modelId,
      blockGeodeIds[0],
    );
    const item = modelBlocksPolyhedronAttribute.modelBlocksPolyhedronAttributeItem(
      modelId,
      blockGeodeIds[0],
    );
    const [minimum, maximum] = modelBlocksPolyhedronAttribute.modelBlocksPolyhedronAttributeRange(
      modelId,
      blockGeodeIds[0],
    );
    const colorMap = modelBlocksPolyhedronAttribute.modelBlocksPolyhedronAttributeColorMap(
      modelId,
      blockGeodeIds[0],
    );
    const no_data_color = modelBlocksPolyhedronAttribute.modelBlocksPolyhedronAttributeNoDataColor(
      modelId,
      blockGeodeIds[0],
    );
    const attribute = { name, item, minimum, maximum, colorMap, no_data_color };
    if (isAttributeValid(attribute)) {
      await modelBlocksPolyhedronAttribute.setModelBlocksPolyhedronAttribute(
        modelId,
        blockGeodeIds,
        attribute,
      );
    }
  }

  async function setModelBlocksActiveColoring(
    modelId: ModelId,
    blockGeodeIds: NonEmptyArray<BlockGeodeId>,
    activeColoring: ColoringType,
    collectionId?: GeodeId,
  ): Promise<void> {
    const totalBlockGeodeIds = await dataStore.getBlocksGeodeIds(modelId);
    if (blockGeodeIds.length === totalBlockGeodeIds.length) {
      await modelBlocksCommonStyle.mutateModelBlocksTypeColoring(modelId, {
        active: activeColoring,
      });
    }
    await modelCommonStyle.mutateComponentStyles(modelId, blockGeodeIds, {
      coloring: { active: activeColoring },
    });
    if (activeColoring === "constant" || activeColoring === "random") {
      const color = modelBlockColor(modelId, blockGeodeIds[0]);
      await setModelBlocksColor(modelId, blockGeodeIds, color, activeColoring, collectionId);
      return;
    }

    if (activeColoring === "vertex") {
      await applyVertexColoring(modelId, blockGeodeIds);
    } else if (activeColoring === "polyhedron") {
      await applyPolyhedronColoring(modelId, blockGeodeIds);
    }
  }

  return {
    setModelBlocksColor,
    modelBlockColoring,
    modelBlockColor,
    modelBlockActiveColoring,
    setModelBlocksActiveColoring,
  };
}
