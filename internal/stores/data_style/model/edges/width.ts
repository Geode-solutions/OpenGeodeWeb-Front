// Local imports
import {
  EDGES_COMPONENT_TYPES,
  useModelComponentEdgesStyle,
} from "@ogw_internal/stores/data_style/model/edges/component";
import type { EdgeWidth } from "@geode/opengeodeweb-viewer/schema_types";
import type { ModelId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useModelEdgesCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.model.edges.width;

export function useModelEdgesWidthStyle(viewerId: ViewerId): {
  modelEdgesWidth: (modelId: ModelId) => EdgeWidth | undefined;
  setModelEdgesWidth: (modelId: ModelId, width: EdgeWidth) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const modelEdgesCommonStyle = useModelEdgesCommonStyle(viewerId);
  const componentsEdgesStyles = EDGES_COMPONENT_TYPES.map((type) =>
    useModelComponentEdgesStyle(viewerId, type),
  );

  function modelEdgesWidth(modelId: ModelId): EdgeWidth | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- edges style values are dynamically typed at runtime.
    return modelEdgesCommonStyle.modelEdgesStyle(modelId).width as EdgeWidth | undefined;
  }

  async function setModelEdgesWidth(modelId: ModelId, width: EdgeWidth): Promise<unknown> {
    const params = { viewer_id: viewerId, id: modelId, width };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          const [mutateResult] = await Promise.all([
            modelEdgesCommonStyle.mutateModelEdgesStyle(modelId, { width }),
            ...componentsEdgesStyles.map(async (edgesStyle) => {
              await edgesStyle.mutateStyledEdges(modelId, { width });
            }),
          ]);
          return mutateResult;
        },
      },
    );
    return result;
  }

  return {
    modelEdgesWidth,
    setModelEdgesWidth,
  };
}
