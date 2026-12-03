import type { ComponentStyleFunctions } from "./visibility_dispatch";
import type { ModelId } from "@ogw_front/types/identifiers";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useLightModelVisibility } from "@ogw_internal/stores/data_style/light/model/visibility";
import { useModelComponentsVisibilityGetters } from "./visibility_getters";
import { useModelComponentsVisibilitySetters } from "./visibility_components";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const model_schemas = viewer_schemas.opengeodeweb_viewer.model;

type UseModelVisibilityStyleReturn = {
  modelVisibility: (modelId: ModelId) => Visibility | undefined;
  setModelVisibility: (modelId: ModelId, visibility: Visibility) => Promise<unknown>;
} & ReturnType<typeof useModelComponentsVisibilitySetters> &
  ReturnType<typeof useModelComponentsVisibilityGetters>;

function useRemoteModelVisibilityStyle(
  componentStyleFunctions: ComponentStyleFunctions,
): UseModelVisibilityStyleReturn {
  const dataStyleState = useDataStyleState();
  const lightModelVisibility = useLightModelVisibility();
  const viewerStore = useViewerStore();
  function modelVisibility(modelId: ModelId): Visibility | undefined {
    return dataStyleState.getStyle(modelId).visibility;
  }
  async function setModelVisibility(modelId: ModelId, visibility: Visibility): Promise<unknown> {
    const schema = model_schemas.visibility;
    const params = {
      id: modelId,
      visibility,
    };
    const result = await viewerStore.request(
      {
        schema,
        params,
      },
      {
        response_function: async () => {
          lightModelVisibility.setLightModelVisibility(modelId, visibility);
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
    modelVisibility,
    setModelVisibility,
    ...useModelComponentsVisibilitySetters(componentStyleFunctions),
    ...useModelComponentsVisibilityGetters(),
  };
}

export { useRemoteModelVisibilityStyle };
export { getModelComponentsMap, dispatchToComponentTypes } from "./visibility_dispatch";
