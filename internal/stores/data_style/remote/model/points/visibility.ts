// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import {
  POINTS_COMPONENT_TYPES,
  useRemoteModelComponentPointsStyle,
} from "@ogw_internal/stores/data_style/remote/model/points/component";
import type { ModelId } from "@ogw_front/types/identifiers";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useLightModelPointsVisibility } from "@ogw_internal/stores/data_style/light/model/points/visibility";
import { useRemoteModelPointsCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.model.points.visibility;

export function useRemoteModelPointsVisibilityStyle(): {
  modelPointsVisibility: (modelId: ModelId) => Visibility | undefined;
  setModelPointsVisibility: (modelId: ModelId, visibility: Visibility) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const lightModelPointsVisibility = useLightModelPointsVisibility();
  const modelPointsCommonStyle = useRemoteModelPointsCommonStyle();
  const componentsPointsStyles = POINTS_COMPONENT_TYPES.map((type) =>
    useRemoteModelComponentPointsStyle(type),
  );

  function modelPointsVisibility(modelId: ModelId): Visibility | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- points style values are dynamically typed at runtime.
    return modelPointsCommonStyle.modelPointsStyle(modelId).visibility as Visibility | undefined;
  }

  async function setModelPointsVisibility(
    modelId: ModelId,
    visibility: Visibility,
  ): Promise<unknown> {
    const params = { id: modelId, visibility };
    const result = await viewerStore.request(
      { schema, params },
      {
        response_function: async () => {
          lightModelPointsVisibility.setLightModelPointsVisibility(modelId, visibility);
          const [mutateResult] = await Promise.all([
            modelPointsCommonStyle.mutateModelPointsStyle(modelId, { visibility }),
            ...componentsPointsStyles.map(async (pointsStyle) => {
              await pointsStyle.mutateStyledPoints(modelId, { visibility });
            }),
          ]);
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    modelPointsVisibility,
    setModelPointsVisibility,
  };
}
