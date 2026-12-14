import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { ModelVisibilitySchema } from "./common_schemas";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { useDataStore } from "@ogw_front/stores/data";
import { useLightModelTypeVisibility } from "@ogw_internal/stores/data_style/light/model/common_visibility";
import { useRemoteModelComponentsStyleMutation } from "./common_mutations";
import { useViewerStore } from "@ogw_front/stores/viewer";

interface UseModelTypeVisibilityReturn {
  setModelTypeRemoteVisibility: (
    modelId: ModelId,
    componentIds: ModelComponentId[],
    visibility: Visibility,
    schema: ModelVisibilitySchema,
  ) => Promise<unknown>;
}

function useRemoteModelTypeVisibility(viewerId: ViewerId): UseModelTypeVisibilityReturn {
  const dataStore = useDataStore();
  const viewerStore = useViewerStore();
  const lightModelTypeVisibility = useLightModelTypeVisibility(viewerId);
  const { mutateComponentStyles } = useRemoteModelComponentsStyleMutation(viewerId);

  async function setModelTypeRemoteVisibility(
    modelId: ModelId,
    componentIds: ModelComponentId[],
    visibility: Visibility,
    schema: ModelVisibilitySchema,
  ): Promise<unknown> {
    if (!componentIds?.length) {
      return undefined;
    }

    const blockIds = await dataStore.getMeshComponentsBlockIds(modelId, componentIds);
    if (!blockIds?.length) {
      return undefined;
    }
    const params = { viewer_id: viewerId, id: modelId, block_ids: blockIds, visibility };
    const result = await viewerStore.request(
      { schema, params },
      {
        response_function: async () => {
          await mutateComponentStyles(modelId, componentIds, { visibility });
          // The light view shown while the camera moves follows the components too
          lightModelTypeVisibility.setModelComponentsLightVisibility(
            modelId,
            componentIds,
            visibility,
          );
        },
      },
    );
    return result;
  }

  return { setModelTypeRemoteVisibility };
}

export { useRemoteModelTypeVisibility };
