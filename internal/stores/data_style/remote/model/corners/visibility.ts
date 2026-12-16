import type { CornerId, ModelId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useRemoteModelCommonStyle } from "@ogw_internal/stores/data_style/remote/model/common";
import { useRemoteModelCornersCommonStyle } from "./common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const schema = viewer_schemas.opengeodeweb_viewer.model.corners.visibility;

interface ModelCornersVisibilityApi {
  setModelCornersRemoteVisibility: (
    modelId: ModelId,
    corners_ids: CornerId[],
    visibility: Visibility,
  ) => Promise<unknown>;
  modelCornerRemoteVisibility: (modelId: ModelId, corner_id?: CornerId) => unknown;
}

export function useRemoteModelCornersVisibility(viewerId: ViewerId): ModelCornersVisibilityApi {
  const modelCommonStyle = useRemoteModelCommonStyle(viewerId);
  const modelCornersCommonStyle = useRemoteModelCornersCommonStyle(viewerId);

  function modelCornerRemoteVisibility(modelId: ModelId, corner_id?: CornerId): unknown {
    return modelCornersCommonStyle.modelCornerRemoteStyle(modelId, corner_id).visibility;
  }

  async function setModelCornersRemoteVisibility(
    modelId: ModelId,
    corners_ids: CornerId[],
    visibility: Visibility,
  ): Promise<unknown> {
    const result = await modelCommonStyle.setModelTypeRemoteVisibility(
      modelId,
      corners_ids,
      visibility,
      schema,
    );
    return result;
  }

  return { setModelCornersRemoteVisibility, modelCornerRemoteVisibility };
}
