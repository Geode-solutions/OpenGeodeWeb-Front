import type { LineId, ModelId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useRemoteModelCommonStyle } from "@ogw_internal/stores/data_style/remote/model/common";
import { useRemoteModelLinesCommonStyle } from "./common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const schema = viewer_schemas.opengeodeweb_viewer.model.lines.visibility;

export function useRemoteModelLinesVisibility(viewerId: ViewerId): {
  setModelLinesRemoteVisibility: (
    modelId: ModelId,
    lines_ids: LineId[],
    visibility: Visibility,
  ) => Promise<unknown>;
  modelLineRemoteVisibility: (modelId: ModelId, line_id?: LineId) => unknown;
} {
  const modelCommonStyle = useRemoteModelCommonStyle(viewerId);
  const modelLinesCommonStyle = useRemoteModelLinesCommonStyle(viewerId);

  function modelLineRemoteVisibility(modelId: ModelId, line_id?: LineId): unknown {
    return modelLinesCommonStyle.modelLineRemoteStyle(modelId, line_id).visibility;
  }

  async function setModelLinesRemoteVisibility(
    modelId: ModelId,
    lines_ids: LineId[],
    visibility: Visibility,
  ): Promise<unknown> {
    const result = await modelCommonStyle.setModelTypeRemoteVisibility(
      modelId,
      lines_ids,
      visibility,
      schema,
    );
    return result;
  }

  return { setModelLinesRemoteVisibility, modelLineRemoteVisibility };
}
