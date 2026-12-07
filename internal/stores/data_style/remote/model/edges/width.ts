// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import {
  EDGES_COMPONENT_TYPES,
  useRemoteModelComponentEdgesStyle,
} from "@ogw_internal/stores/data_style/remote/model/edges/component";
import type { EdgeWidth } from "@geode/opengeodeweb-viewer/schema_types";
import type { ModelId } from "@ogw_front/types/identifiers";
import { useLightModelEdgesWidth } from "@ogw_internal/stores/data_style/light/model/edges/width";
import { useRemoteModelEdgesCommonStyle } from "./common";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.model.edges.width;

export function useRemoteModelEdgesWidthStyle(): {
  modelEdgesRemoteWidth: (modelId: ModelId) => EdgeWidth | undefined;
  setModelEdgesRemoteWidth: (modelId: ModelId, width: EdgeWidth) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const modelEdgesLightWidth = useLightModelEdgesWidth();
  const modelEdgesCommonStyle = useRemoteModelEdgesCommonStyle();
  const componentsEdgesStyles = EDGES_COMPONENT_TYPES.map((type) =>
    useRemoteModelComponentEdgesStyle(type),
  );

  function modelEdgesRemoteWidth(modelId: ModelId): EdgeWidth | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- edges style values are dynamically typed at runtime.
    return modelEdgesCommonStyle.modelEdgesRemoteStyle(modelId).width as EdgeWidth | undefined;
  }

  async function setModelEdgesRemoteWidth(modelId: ModelId, width: EdgeWidth): Promise<unknown> {
    const params = { id: modelId, width };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          modelEdgesLightWidth.setModelEdgesLightWidth(modelId, width);
          const [mutateResult] = await Promise.all([
            modelEdgesCommonStyle.mutateModelEdgesRemoteStyle(modelId, { width }),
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
    modelEdgesRemoteWidth,
    setModelEdgesRemoteWidth,
  };
}
