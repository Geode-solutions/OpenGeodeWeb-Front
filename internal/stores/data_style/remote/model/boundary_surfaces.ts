import {
  BOUNDARY_SURFACES_DEFAULT_OPACITY,
  SURFACES_DEFAULT_COLOR,
} from "@ogw_front/utils/default_styles/constants";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import { modelComponentRelationsOf, modelComponentsOfType } from "@ogw_internal/database/queries";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import type { ModelComponentRecord } from "@ogw_internal/database/tables/model_components";
import type { ModelComponentRelationRecord } from "@ogw_internal/database/tables/model_components_relation";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { dataDb } from "@ogw_internal/database/accessors";
import { isImplicitModelType } from "@ogw_front/utils/implicit_model";
import { useRemoteModelCommonStyle } from "@ogw_internal/stores/data_style/remote/model/common";

const MODEL_BOUNDARY_TYPE = "ModelBoundary";

// The items of the model's ModelBoundary collections, read from its stored relations
async function modelBoundarySurfaces(modelId: ModelId): Promise<ModelComponentId[]> {
  const boundaries = await modelComponentsOfType(modelId, MODEL_BOUNDARY_TYPE).toArray();
  const boundaryIds = new Set(
    boundaries.map((boundary: ModelComponentRecord) => boundary.geode_id),
  );
  if (boundaryIds.size === 0) {
    return [];
  }
  const relations = await modelComponentRelationsOf(modelId)
    .and(
      (relation: ModelComponentRelationRecord) =>
        relation.type === "collection" && boundaryIds.has(relation.parent),
    )
    .toArray();
  return [...new Set(relations.map((relation: ModelComponentRelationRecord) => relation.child))];
}

// The boundary surfaces lie on the blocks: an implicit model hides them so that its Blocks
// Colormap shows, a BRep draws them translucent so that its inside shows
function boundarySurfacesStyle(geodeObjectType: GeodeObjectType): StyleValues | undefined {
  if (isImplicitModelType(geodeObjectType)) {
    return { visibility: false };
  }
  if (geodeObjectType === "BRep") {
    return {
      coloring: {
        constant: { ...SURFACES_DEFAULT_COLOR, alpha: BOUNDARY_SURFACES_DEFAULT_OPACITY },
      },
    };
  }
  return undefined;
}

// Needs the model's item, components and relations stored first
function useBoundarySurfacesDefaultStyle(viewerId: ViewerId): (modelId: ModelId) => Promise<void> {
  const modelCommonStyle = useRemoteModelCommonStyle(viewerId);

  return async (modelId): Promise<void> => {
    const dataItem = await dataDb().get(modelId);
    const style = dataItem && boundarySurfacesStyle(dataItem.geode_object_type);
    if (style === undefined) {
      return;
    }
    const surfaces = await modelBoundarySurfaces(modelId);
    if (surfaces.length === 0) {
      return;
    }
    await modelCommonStyle.mutateComponentStyles(modelId, surfaces, style);
  };
}

export { useBoundarySurfacesDefaultStyle };
