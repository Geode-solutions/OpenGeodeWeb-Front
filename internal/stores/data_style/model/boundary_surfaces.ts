import {
  BOUNDARY_SURFACES_DEFAULT_OPACITY,
  SURFACES_DEFAULT_COLOR,
} from "@ogw_front/utils/default_styles/constants";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import type { ModelComponentInput } from "@ogw_internal/stores/data/model/types";
import type { StyleValues } from "@ogw_internal/stores/data_style/types";
import { useModelCommonStyle } from "@ogw_internal/stores/data_style/model/common";

const MODEL_BOUNDARY_TYPE = "ModelBoundary";

// The surfaces of the model's ModelBoundary collections
function modelBoundarySurfaces(
  collectionComponents: readonly Readonly<ModelComponentInput>[],
): ModelComponentId[] {
  const surfaces = new Set<ModelComponentId>();
  for (const component of collectionComponents) {
    if (component.type === MODEL_BOUNDARY_TYPE) {
      for (const item of component.items ?? []) {
        surfaces.add(item);
      }
    }
  }
  return [...surfaces];
}

// The boundary surfaces lie on the blocks: an implicit structural model hides them so that its
// Blocks colormap shows, a BRep draws them translucent so that its inside shows
function boundarySurfacesStyle(geodeObjectType: GeodeObjectType): StyleValues | undefined {
  if (geodeObjectType === "ImplicitStructuralModel") {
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

function useBoundarySurfacesDefaultStyle(): (
  modelId: ModelId,
  geodeObjectType: GeodeObjectType,
  collectionComponents: readonly Readonly<ModelComponentInput>[],
) => Promise<void> {
  const modelCommonStyle = useModelCommonStyle();

  return async (modelId, geodeObjectType, collectionComponents): Promise<void> => {
    const style = boundarySurfacesStyle(geodeObjectType);
    const surfaces = modelBoundarySurfaces(collectionComponents);
    if (style === undefined || surfaces.length === 0) {
      return;
    }
    await modelCommonStyle.mutateComponentStyles(modelId, surfaces, style);
  };
}

export { useBoundarySurfacesDefaultStyle };
