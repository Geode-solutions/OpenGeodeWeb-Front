import type { BlockGeodeId, ModelId } from "@ogw_front/types/identifiers";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { ColoringType } from "@ogw_front/types/attribute";
import type { GeodeId } from "@geode/opengeodeweb-microservice/schema_types";
import type { NonEmptyArray } from "@ogw_front/utils/arrays";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { isAttributeValid } from "@ogw_internal/stores/data_style/remote/attribute_valid";
import { useDataStore } from "@ogw_front/stores/data";
import { useRemoteModelBlocksCommonStyle } from "./common";
import { useRemoteModelBlocksPolyhedronAttribute } from "./polyhedron";
import { useRemoteModelBlocksVertexAttribute } from "./vertex";
import { useRemoteModelCommonStyle } from "@ogw_internal/stores/data_style/remote/model/common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const schema = viewer_schemas.opengeodeweb_viewer.model.blocks.color;

export function useRemoteModelBlocksColor(viewerId: ViewerId): {
  modelBlockRemoteColoring: (modelId: ModelId, block_geode_id?: BlockGeodeId) => StyleValues;
  modelBlockRemoteColor: (modelId: ModelId, block_geode_id?: BlockGeodeId) => ColorRGBA | undefined;
  setModelBlocksRemoteColor: (
    modelId: ModelId,
    blockGeodeIds: BlockGeodeId[],
    color: ColorRGBA | undefined,
    activeColoring?: ColoringType,
    collectionId?: GeodeId,
  ) => Promise<unknown>;
  modelBlockRemoteActiveColoring: (modelId: ModelId, block_geode_id?: BlockGeodeId) => unknown;
  setModelBlocksRemoteActiveColoring: (
    modelId: ModelId,
    blockGeodeIds: NonEmptyArray<BlockGeodeId>,
    activeColoring: ColoringType,
    collectionId?: GeodeId,
  ) => Promise<void>;
} {
  const dataStore = useDataStore();
  const modelCommonStyle = useRemoteModelCommonStyle(viewerId);
  const modelBlocksCommonStyle = useRemoteModelBlocksCommonStyle(viewerId);
  const modelBlocksVertexAttribute = useRemoteModelBlocksVertexAttribute(viewerId);
  const modelBlocksPolyhedronAttribute = useRemoteModelBlocksPolyhedronAttribute(viewerId);

  function modelBlockRemoteColoring(modelId: ModelId, block_geode_id?: BlockGeodeId): StyleValues {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    return modelBlocksCommonStyle.modelBlockRemoteStyle(modelId, block_geode_id)
      .coloring as StyleValues;
  }

  function modelBlockRemoteColor(
    modelId: ModelId,
    block_geode_id?: BlockGeodeId,
  ): ColorRGBA | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring.constant shape is defined by the data style schema.
    return modelBlockRemoteColoring(modelId, block_geode_id).constant as ColorRGBA | undefined;
  }

  async function setModelBlocksRemoteColor(
    modelId: ModelId,
    blockGeodeIds: BlockGeodeId[],
    color: ColorRGBA | undefined,
    activeColoring = "constant",
    collectionId?: GeodeId,
  ): Promise<unknown> {
    const result = await modelCommonStyle.setModelTypeRemoteColor(
      modelId,
      blockGeodeIds,
      color,
      schema,
      activeColoring,
      collectionId,
    );
    return result;
  }

  function modelBlockRemoteActiveColoring(
    modelId: ModelId,
    block_geode_id?: BlockGeodeId,
  ): unknown {
    return modelBlockRemoteColoring(modelId, block_geode_id).active;
  }

  async function applyVertexColoring(
    modelId: ModelId,
    blockGeodeIds: NonEmptyArray<BlockGeodeId>,
  ): Promise<void> {
    const name = modelBlocksVertexAttribute.modelBlocksRemoteVertexAttributeName(
      modelId,
      blockGeodeIds[0],
    );
    const item = modelBlocksVertexAttribute.modelBlocksRemoteVertexAttributeItem(
      modelId,
      blockGeodeIds[0],
    );
    const [minimum, maximum] = modelBlocksVertexAttribute.modelBlocksRemoteVertexAttributeRange(
      modelId,
      blockGeodeIds[0],
    );
    const colorMap = modelBlocksVertexAttribute.modelBlocksRemoteVertexAttributeColorMap(
      modelId,
      blockGeodeIds[0],
    );
    const no_data_color = modelBlocksVertexAttribute.modelBlocksRemoteVertexAttributeNoDataColor(
      modelId,
      blockGeodeIds[0],
    );
    const attribute = { name, item, minimum, maximum, colorMap, no_data_color };
    if (isAttributeValid(attribute)) {
      await modelBlocksVertexAttribute.setModelBlocksRemoteVertexAttribute(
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
    const name = modelBlocksPolyhedronAttribute.modelBlocksRemotePolyhedronAttributeName(
      modelId,
      blockGeodeIds[0],
    );
    const item = modelBlocksPolyhedronAttribute.modelBlocksRemotePolyhedronAttributeItem(
      modelId,
      blockGeodeIds[0],
    );
    const [minimum, maximum] =
      modelBlocksPolyhedronAttribute.modelBlocksRemotePolyhedronAttributeRange(
        modelId,
        blockGeodeIds[0],
      );
    const colorMap = modelBlocksPolyhedronAttribute.modelBlocksRemotePolyhedronAttributeColorMap(
      modelId,
      blockGeodeIds[0],
    );
    const no_data_color =
      modelBlocksPolyhedronAttribute.modelBlocksRemotePolyhedronAttributeNoDataColor(
        modelId,
        blockGeodeIds[0],
      );
    const attribute = { name, item, minimum, maximum, colorMap, no_data_color };
    if (isAttributeValid(attribute)) {
      await modelBlocksPolyhedronAttribute.setModelBlocksRemotePolyhedronAttribute(
        modelId,
        blockGeodeIds,
        attribute,
      );
    }
  }

  async function setModelBlocksRemoteActiveColoring(
    modelId: ModelId,
    blockGeodeIds: NonEmptyArray<BlockGeodeId>,
    activeColoring: ColoringType,
    collectionId?: GeodeId,
  ): Promise<void> {
    const totalBlockGeodeIds = await dataStore.getBlocksGeodeIds(modelId);
    if (blockGeodeIds.length === totalBlockGeodeIds.length) {
      await modelBlocksCommonStyle.mutateModelBlocksRemoteTypeColoring(modelId, {
        active: activeColoring,
      });
    }
    await modelCommonStyle.mutateComponentStyles(modelId, blockGeodeIds, {
      coloring: { active: activeColoring },
    });
    if (activeColoring === "constant" || activeColoring === "random") {
      const color = modelBlockRemoteColor(modelId, blockGeodeIds[0]);
      await setModelBlocksRemoteColor(modelId, blockGeodeIds, color, activeColoring, collectionId);
      return;
    }

    if (activeColoring === "vertex") {
      await applyVertexColoring(modelId, blockGeodeIds);
    } else if (activeColoring === "polyhedron") {
      await applyPolyhedronColoring(modelId, blockGeodeIds);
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
