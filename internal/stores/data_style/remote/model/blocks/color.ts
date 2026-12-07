import type { BlockId, ModelId } from "@ogw_front/types/identifiers";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { ColoringType } from "@ogw_front/types/attribute";
import type { GeodeId } from "@geode/opengeodeweb-microservice/schema_types";
import type { NonEmptyArray } from "@ogw_front/utils/arrays";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import { isAttributeValid } from "@ogw_internal/stores/data_style/remote/attribute_valid";
import { useDataStore } from "@ogw_front/stores/data";
import { useRemoteModelBlocksCommonStyle } from "./common";
import { useRemoteModelBlocksPolyhedronAttribute } from "./polyhedron";
import { useRemoteModelBlocksVertexAttribute } from "./vertex";
import { useRemoteModelCommonStyle } from "@ogw_internal/stores/data_style/remote/model/common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const schema = viewer_schemas.opengeodeweb_viewer.model.blocks.color;

export function useRemoteModelBlocksColor(): {
  modelBlockRemoteColoring: (modelId: ModelId, block_id?: BlockId) => StyleValues;
  modelBlockRemoteColor: (modelId: ModelId, block_id?: BlockId) => ColorRGBA | undefined;
  setModelBlocksRemoteColor: (
    modelId: ModelId,
    blockIds: BlockId[],
    color: ColorRGBA | undefined,
    activeColoring?: ColoringType,
    collectionId?: GeodeId,
  ) => Promise<unknown>;
  modelBlockRemoteActiveColoring: (modelId: ModelId, block_id?: BlockId) => unknown;
  setModelBlocksRemoteActiveColoring: (
    modelId: ModelId,
    blockIds: NonEmptyArray<BlockId>,
    activeColoring: ColoringType,
    collectionId?: GeodeId,
  ) => Promise<void>;
} {
  const dataStore = useDataStore();
  const modelCommonStyle = useRemoteModelCommonStyle();
  const modelBlocksCommonStyle = useRemoteModelBlocksCommonStyle();
  const modelBlocksVertexAttribute = useRemoteModelBlocksVertexAttribute();
  const modelBlocksPolyhedronAttribute = useRemoteModelBlocksPolyhedronAttribute();

  function modelBlockRemoteColoring(modelId: ModelId, block_id?: BlockId): StyleValues {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    return modelBlocksCommonStyle.modelBlockRemoteStyle(modelId, block_id).coloring as StyleValues;
  }

  function modelBlockRemoteColor(modelId: ModelId, block_id?: BlockId): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return modelBlockRemoteColoring(modelId, block_id).constant as ColorRGBA | undefined;
  }

  async function setModelBlocksRemoteColor(
    modelId: ModelId,
    blockIds: BlockId[],
    color: ColorRGBA | undefined,
    activeColoring = "constant",
    collectionId?: GeodeId,
  ): Promise<unknown> {
    const result = await modelCommonStyle.setModelTypeRemoteColor(
      modelId,
      blockIds,
      color,
      schema,
      activeColoring,
      collectionId,
    );
    return result;
  }

  function modelBlockRemoteActiveColoring(modelId: ModelId, block_id?: BlockId): unknown {
    return modelBlockRemoteColoring(modelId, block_id).active;
  }

  async function applyVertexColoring(
    modelId: ModelId,
    blockIds: NonEmptyArray<BlockId>,
  ): Promise<void> {
    const name = modelBlocksVertexAttribute.modelBlocksRemoteVertexAttributeName(
      modelId,
      blockIds[0],
    );
    const item = modelBlocksVertexAttribute.modelBlocksRemoteVertexAttributeItem(
      modelId,
      blockIds[0],
    );
    const [minimum, maximum] = modelBlocksVertexAttribute.modelBlocksRemoteVertexAttributeRange(
      modelId,
      blockIds[0],
    );
    const colorMap = modelBlocksVertexAttribute.modelBlocksRemoteVertexAttributeColorMap(
      modelId,
      blockIds[0],
    );
    const no_data_color = modelBlocksVertexAttribute.modelBlocksRemoteVertexAttributeNoDataColor(
      modelId,
      blockIds[0],
    );
    const attribute = { name, item, minimum, maximum, colorMap, no_data_color };
    if (isAttributeValid(attribute)) {
      await modelBlocksVertexAttribute.setModelBlocksRemoteVertexAttribute(
        modelId,
        blockIds,
        attribute,
      );
    }
  }

  async function applyPolyhedronColoring(
    modelId: ModelId,
    blockIds: NonEmptyArray<BlockId>,
  ): Promise<void> {
    const name = modelBlocksPolyhedronAttribute.modelBlocksRemotePolyhedronAttributeName(
      modelId,
      blockIds[0],
    );
    const item = modelBlocksPolyhedronAttribute.modelBlocksRemotePolyhedronAttributeItem(
      modelId,
      blockIds[0],
    );
    const [minimum, maximum] =
      modelBlocksPolyhedronAttribute.modelBlocksRemotePolyhedronAttributeRange(
        modelId,
        blockIds[0],
      );
    const colorMap = modelBlocksPolyhedronAttribute.modelBlocksRemotePolyhedronAttributeColorMap(
      modelId,
      blockIds[0],
    );
    const no_data_color =
      modelBlocksPolyhedronAttribute.modelBlocksRemotePolyhedronAttributeNoDataColor(
        modelId,
        blockIds[0],
      );
    const attribute = { name, item, minimum, maximum, colorMap, no_data_color };
    if (isAttributeValid(attribute)) {
      await modelBlocksPolyhedronAttribute.setModelBlocksRemotePolyhedronAttribute(
        modelId,
        blockIds,
        attribute,
      );
    }
  }

  async function setModelBlocksRemoteActiveColoring(
    modelId: ModelId,
    blockIds: NonEmptyArray<BlockId>,
    activeColoring: ColoringType,
    collectionId?: GeodeId,
  ): Promise<void> {
    const totalBlockIds = await dataStore.getBlocksGeodeIds(modelId);
    if (blockIds.length === totalBlockIds.length) {
      await modelBlocksCommonStyle.mutateModelBlocksRemoteTypeColoring(modelId, {
        active: activeColoring,
      });
    }
    await modelCommonStyle.mutateComponentStyles(modelId, blockIds, {
      coloring: { active: activeColoring },
    });
    if (activeColoring === "constant" || activeColoring === "random") {
      const color = modelBlockRemoteColor(modelId, blockIds[0]);
      await setModelBlocksRemoteColor(modelId, blockIds, color, activeColoring, collectionId);
      return;
    }

    if (activeColoring === "vertex") {
      await applyVertexColoring(modelId, blockIds);
    } else if (activeColoring === "polyhedron") {
      await applyPolyhedronColoring(modelId, blockIds);
    }
  }

  return {
    setModelBlocksRemoteColor,
    modelBlockRemoteColoring,
    modelBlockRemoteColor,
    modelBlockRemoteActiveColoring,
    setModelBlocksRemoteActiveColoring,
  };
}
