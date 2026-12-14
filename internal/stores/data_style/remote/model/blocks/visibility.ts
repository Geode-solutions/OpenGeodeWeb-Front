import type { BlockGeodeId, ModelId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useRemoteModelBlocksCommonStyle } from "./common";
import { useRemoteModelCommonStyle } from "@ogw_internal/stores/data_style/remote/model/common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const schema = viewer_schemas.opengeodeweb_viewer.model.blocks.visibility;

export function useRemoteModelBlocksVisibility(viewerId: ViewerId): {
  setModelBlocksRemoteVisibility: (
    modelId: ModelId,
    blocks_geode_ids: BlockGeodeId[],
    visibility: Visibility,
  ) => Promise<unknown>;
  modelBlockRemoteVisibility: (modelId: ModelId, block_geode_id?: BlockGeodeId) => unknown;
} {
  const modelCommonStyle = useRemoteModelCommonStyle(viewerId);
  const modelBlocksCommonStyle = useRemoteModelBlocksCommonStyle(viewerId);

  function modelBlockRemoteVisibility(modelId: ModelId, block_geode_id?: BlockGeodeId): unknown {
    return modelBlocksCommonStyle.modelBlockRemoteStyle(modelId, block_geode_id).visibility;
  }

  async function setModelBlocksRemoteVisibility(
    modelId: ModelId,
    blocks_geode_ids: BlockGeodeId[],
    visibility: Visibility,
  ): Promise<unknown> {
    const result = await modelCommonStyle.setModelTypeRemoteVisibility(
      modelId,
      blocks_geode_ids,
      visibility,
      schema,
    );
    return result;
  }

  return { setModelBlocksRemoteVisibility, modelBlockRemoteVisibility };
}
