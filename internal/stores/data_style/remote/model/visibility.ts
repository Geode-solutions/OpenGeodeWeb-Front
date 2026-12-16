import type { ComponentStyleFunctions } from "./visibility_dispatch";
import type { ModelId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useLightModelVisibility } from "@ogw_internal/stores/data_style/light/model/visibility";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useRemoteModelComponentsVisibilityGetters } from "./visibility_getters";
import { useRemoteModelComponentsVisibilitySetters } from "./visibility_components";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const model_schemas = viewer_schemas.opengeodeweb_viewer.model;

type UseModelVisibilityStyleReturn = {
  modelRemoteVisibility: (modelId: ModelId) => Visibility | undefined;
  setModelRemoteVisibility: (modelId: ModelId, visibility: Visibility) => Promise<unknown>;
} & ReturnType<typeof useRemoteModelComponentsVisibilitySetters> &
  ReturnType<typeof useRemoteModelComponentsVisibilityGetters>;

function useRemoteModelVisibilityStyle(
  viewerId: ViewerId,
  componentStyleFunctions: ComponentStyleFunctions,
): UseModelVisibilityStyleReturn {
  const dataStyleState = useRemoteDataStyleState(viewerId);
  const modelLightVisibility = useLightModelVisibility(viewerId);
  const viewerStore = useViewerStore();
  function modelRemoteVisibility(modelId: ModelId): Visibility | undefined {
    return dataStyleState.getStyle(modelId).visibility;
  }
  async function setModelRemoteVisibility(
    modelId: ModelId,
    visibility: Visibility,
  ): Promise<unknown> {
    const schema = model_schemas.visibility;
    const params = { viewer_id: viewerId, id: modelId, visibility };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          modelLightVisibility.setModelLightVisibility(modelId, visibility);
          await dataStyleState.mutateStyle(modelId, {
            visibility,
          });
          return {
            id: modelId,
            visibility,
          };
        },
      },
    );
    return result;
  }
  return {
    modelRemoteVisibility,
    setModelRemoteVisibility,
    ...useRemoteModelComponentsVisibilitySetters(viewerId, componentStyleFunctions),
    ...useRemoteModelComponentsVisibilityGetters(viewerId),
  };
}

export { useRemoteModelVisibilityStyle };
export { getModelComponentsRemoteMap, dispatchToComponentTypes } from "./visibility_dispatch";
