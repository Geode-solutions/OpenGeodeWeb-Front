// Local imports
import {
  POINTS_COMPONENT_TYPES,
  useRemoteModelComponentPointsStyle,
} from "@ogw_internal/stores/data_style/remote/model/points/component";
import type { ModelId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useLightModelPointsVisibility } from "@ogw_internal/stores/data_style/light/model/points/visibility";
import { useRemoteModelPointsCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.model.points.visibility;

export function useRemoteModelPointsVisibilityStyle(viewerId: ViewerId): {
  modelPointsRemoteVisibility: (modelId: ModelId) => Visibility | undefined;
  setModelPointsRemoteVisibility: (modelId: ModelId, visibility: Visibility) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const modelPointsLightVisibility = useLightModelPointsVisibility(viewerId);
  const modelPointsCommonStyle = useRemoteModelPointsCommonStyle(viewerId);
  const componentsPointsStyles = POINTS_COMPONENT_TYPES.map((type) =>
    useRemoteModelComponentPointsStyle(viewerId, type),
  );

  function modelPointsRemoteVisibility(modelId: ModelId): Visibility | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- points style values are dynamically typed at runtime.
    return modelPointsCommonStyle.modelPointsRemoteStyle(modelId).visibility as
      | Visibility
      | undefined;
  }

  async function setModelPointsRemoteVisibility(
    modelId: ModelId,
    visibility: Visibility,
  ): Promise<unknown> {
    const params = { viewer_id: viewerId, id: modelId, visibility };
    const result = await viewerStore.request(
      { schema, params },
      {
        response_function: async () => {
          modelPointsLightVisibility.setModelPointsLightVisibility(modelId, visibility);
          const [mutateResult] = await Promise.all([
            modelPointsCommonStyle.mutateModelPointsRemoteStyle(modelId, { visibility }),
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
    modelPointsRemoteVisibility,
    setModelPointsRemoteVisibility,
  };
}
