import type { BlockId, ModelId } from "@ogw_front/types/identifiers";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useRemoteModelBlocksCommonStyle } from "./common";
import { useRemoteModelCommonStyle } from "@ogw_internal/stores/data_style/remote/model/common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const schema = viewer_schemas.opengeodeweb_viewer.model.blocks.visibility;

export function useRemoteModelBlocksVisibility(): {
  setModelBlocksRemoteVisibility: (
    modelId: ModelId,
    blocks_ids: BlockId[],
    visibility: Visibility,
  ) => Promise<unknown>;
  modelBlockRemoteVisibility: (modelId: ModelId, block_id?: BlockId) => unknown;
} {
  const modelCommonStyle = useRemoteModelCommonStyle();
  const modelBlocksCommonStyle = useRemoteModelBlocksCommonStyle();

  function modelBlockRemoteVisibility(modelId: ModelId, block_id?: BlockId): unknown {
    return modelBlocksCommonStyle.modelBlockRemoteStyle(modelId, block_id).visibility;
  }

  async function setModelBlocksRemoteVisibility(
    modelId: ModelId,
    blocks_ids: BlockId[],
    visibility: Visibility,
  ): Promise<unknown> {
    const result = await modelCommonStyle.setModelTypeRemoteVisibility(
      modelId,
      blocks_ids,
      visibility,
      schema,
    );
    return result;
  }

  return { setModelBlocksRemoteVisibility, modelBlockRemoteVisibility };
}
