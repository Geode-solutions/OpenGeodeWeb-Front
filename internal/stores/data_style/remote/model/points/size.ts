// Local imports
import {
  POINTS_COMPONENT_TYPES,
  useRemoteModelComponentPointsStyle,
} from "@ogw_internal/stores/data_style/remote/model/points/component";
import type { ModelId } from "@ogw_front/types/identifiers";
import type { PointSize } from "@geode/opengeodeweb-viewer/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useLightModelPointsSize } from "@ogw_internal/stores/data_style/light/model/points/size";
import { useRemoteModelPointsCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.model.points.size;

export function useRemoteModelPointsSizeStyle(viewerId: ViewerId): {
  modelPointsRemoteSize: (modelId: ModelId) => PointSize | undefined;
  setModelPointsRemoteSize: (modelId: ModelId, size: PointSize) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const modelPointsLightSize = useLightModelPointsSize(viewerId);
  const modelPointsCommonStyle = useRemoteModelPointsCommonStyle(viewerId);
  const componentsPointsStyles = POINTS_COMPONENT_TYPES.map((type) =>
    useRemoteModelComponentPointsStyle(viewerId, type),
  );

  function modelPointsRemoteSize(modelId: ModelId): PointSize | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- points style values are dynamically typed at runtime.
    return modelPointsCommonStyle.modelPointsRemoteStyle(modelId).size as PointSize | undefined;
  }

  async function setModelPointsRemoteSize(modelId: ModelId, size: PointSize): Promise<unknown> {
    const params = { viewer_id: viewerId, id: modelId, size };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          modelPointsLightSize.setModelPointsLightSize(modelId, size);
          const [mutateResult] = await Promise.all([
            modelPointsCommonStyle.mutateModelPointsRemoteStyle(modelId, { size }),
            ...componentsPointsStyles.map(async (pointsStyle) => {
              await pointsStyle.mutateStyledPoints(modelId, { size });
            }),
          ]);
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    modelPointsRemoteSize,
    setModelPointsRemoteSize,
  };
}
