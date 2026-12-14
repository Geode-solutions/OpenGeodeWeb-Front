import type { ModelId, SurfaceId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useRemoteModelCommonStyle } from "@ogw_internal/stores/data_style/remote/model/common";
import { useRemoteModelSurfacesCommonStyle } from "./common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const schema = viewer_schemas.opengeodeweb_viewer.model.surfaces.visibility;

export function useRemoteModelSurfacesVisibility(viewerId: ViewerId): {
  setModelSurfacesRemoteVisibility: (
    modelId: ModelId,
    surfaces_ids: readonly SurfaceId[],
    visibility: Visibility,
  ) => Promise<unknown>;
  modelSurfaceRemoteVisibility: (modelId: ModelId, surface_id?: SurfaceId) => unknown;
} {
  const modelCommonStyle = useRemoteModelCommonStyle(viewerId);
  const modelSurfacesCommonStyle = useRemoteModelSurfacesCommonStyle(viewerId);

  function modelSurfaceRemoteVisibility(modelId: ModelId, surface_id?: SurfaceId): unknown {
    return modelSurfacesCommonStyle.modelSurfaceRemoteStyle(modelId, surface_id).visibility;
  }

  async function setModelSurfacesRemoteVisibility(
    modelId: ModelId,
    surfaces_ids: readonly SurfaceId[],
    visibility: Visibility,
  ): Promise<unknown> {
    const result = await modelCommonStyle.setModelTypeRemoteVisibility(
      modelId,
      [...surfaces_ids],
      visibility,
      schema,
    );
    return result;
  }

  return { setModelSurfacesRemoteVisibility, modelSurfaceRemoteVisibility };
}
