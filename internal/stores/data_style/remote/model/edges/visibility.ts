// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

import {
  EDGES_COMPONENT_TYPES,
  useRemoteModelComponentEdgesStyle,
} from "@ogw_internal/stores/data_style/remote/model/edges/component";
import type { ModelId } from "@ogw_front/types/identifiers";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useLightModelEdgesVisibility } from "@ogw_internal/stores/data_style/light/model/edges/visibility";
import { useRemoteModelEdgesCommonStyle } from "./common";
import { useRemoteModelEdgesWidthStyle } from "./width";
import { useViewerStore } from "@ogw_front/stores/viewer";
import { whenDefined } from "@ogw_internal/stores/data_style/remote/when_defined";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.model.edges.visibility;

interface ModelEdgesVisibilityStyleApi {
  modelEdgesRemoteVisibility: (modelId: ModelId) => Visibility | undefined;
  setModelEdgesRemoteVisibility: (modelId: ModelId, visibility: Visibility) => Promise<unknown>;
  applyModelEdgesRemoteStyle: (modelId: ModelId) => Promise<unknown[]>;
}

export function useRemoteModelEdgesVisibilityStyle(): ModelEdgesVisibilityStyleApi {
  const viewerStore = useViewerStore();
  const modelEdgesLightVisibility = useLightModelEdgesVisibility();
  const modelEdgesCommonStyle = useRemoteModelEdgesCommonStyle();
  const modelEdgesWidthStyle = useRemoteModelEdgesWidthStyle();
  const componentsEdgesStyles = EDGES_COMPONENT_TYPES.map((type) =>
    useRemoteModelComponentEdgesStyle(type),
  );

  function modelEdgesRemoteVisibility(modelId: ModelId): Visibility | undefined {
    const { visibility } = modelEdgesCommonStyle.modelEdgesRemoteStyle(modelId);
    if (typeof visibility === "boolean") {
      return visibility;
    }
    return undefined;
  }

  async function setModelEdgesRemoteVisibility(
    modelId: ModelId,
    visibility: Visibility,
  ): Promise<unknown> {
    const params = { id: modelId, visibility };
    const result = await viewerStore.request(
      { schema, params },
      {
        response_function: async () => {
          modelEdgesLightVisibility.setModelEdgesLightVisibility(modelId, visibility);
          await Promise.all([
            modelEdgesCommonStyle.mutateModelEdgesRemoteStyle(modelId, { visibility }),
            ...componentsEdgesStyles.map(async (edgesStyle) => {
              await edgesStyle.mutateStyledEdges(modelId, { visibility });
            }),
          ]);
        },
      },
    );
    return result;
  }

  async function applyModelEdgesRemoteStyle(modelId: ModelId): Promise<unknown[]> {
    const visibilityResult = await whenDefined(
      modelEdgesRemoteVisibility(modelId),
      async (visibility) => {
        const applied = await setModelEdgesRemoteVisibility(modelId, visibility);
        return applied;
      },
    );
    const widthResult = await whenDefined(
      modelEdgesWidthStyle.modelEdgesRemoteWidth(modelId),
      async (width) => {
        const applied = await modelEdgesWidthStyle.setModelEdgesRemoteWidth(modelId, width);
        return applied;
      },
    );
    return [visibilityResult, widthResult];
  }

  return {
    modelEdgesRemoteVisibility,
    setModelEdgesRemoteVisibility,
    applyModelEdgesRemoteStyle,
  };
}
