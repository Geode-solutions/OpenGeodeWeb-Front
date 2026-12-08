import type { BlockGeodeId, ModelId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useModelBlocksCommonStyle } from "./common";
import { useModelCommonStyle } from "@ogw_internal/stores/data_style/model/common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const schema = viewer_schemas.opengeodeweb_viewer.model.blocks.visibility;

export function useModelBlocksVisibility(viewerId: ViewerId): {
  setModelBlocksVisibility: (
    modelId: ModelId,
    blocks_geode_ids: BlockGeodeId[],
    visibility: Visibility,
  ) => Promise<unknown>;
  modelBlockVisibility: (modelId: ModelId, block_geode_id?: BlockGeodeId) => unknown;
} {
  const modelCommonStyle = useModelCommonStyle(viewerId);
  const modelBlocksCommonStyle = useModelBlocksCommonStyle(viewerId);

  function modelBlockVisibility(modelId: ModelId, block_geode_id?: BlockGeodeId): unknown {
    return modelBlocksCommonStyle.modelBlockStyle(modelId, block_geode_id).visibility;
  }

  async function setModelBlocksVisibility(
    modelId: ModelId,
    blocks_geode_ids: BlockGeodeId[],
    visibility: Visibility,
  ): Promise<unknown> {
    const result = await modelCommonStyle.setModelTypeVisibility(
      modelId,
      blocks_geode_ids,
      visibility,
      schema,
    );
    return result;
  }

  return { setModelBlocksVisibility, modelBlockVisibility };
}
