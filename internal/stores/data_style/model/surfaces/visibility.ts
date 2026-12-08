import type { ModelId, SurfaceId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useModelCommonStyle } from "@ogw_internal/stores/data_style/model/common";
import { useModelSurfacesCommonStyle } from "./common";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const schema = viewer_schemas.opengeodeweb_viewer.model.surfaces.visibility;

export function useModelSurfacesVisibility(viewerId: ViewerId): {
  setModelSurfacesVisibility: (
    modelId: ModelId,
    surfaces_ids: readonly SurfaceId[],
    visibility: Visibility,
  ) => Promise<unknown>;
  modelSurfaceVisibility: (modelId: ModelId, surface_id?: SurfaceId) => unknown;
} {
  const modelCommonStyle = useModelCommonStyle(viewerId);
  const modelSurfacesCommonStyle = useModelSurfacesCommonStyle(viewerId);

  function modelSurfaceVisibility(modelId: ModelId, surface_id?: SurfaceId): unknown {
    return modelSurfacesCommonStyle.modelSurfaceStyle(modelId, surface_id).visibility;
  }

  async function setModelSurfacesVisibility(
    modelId: ModelId,
    surfaces_ids: readonly SurfaceId[],
    visibility: Visibility,
  ): Promise<unknown> {
    const result = await modelCommonStyle.setModelTypeVisibility(
      modelId,
      [...surfaces_ids],
      visibility,
      schema,
    );
    return result;
  }

  return { setModelSurfacesVisibility, modelSurfaceVisibility };
}
