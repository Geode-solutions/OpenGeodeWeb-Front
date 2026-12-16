import type { ElementStyleMutation, ElementStyleRequest } from "./types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Components without a viewer object are skipped
export function useRemoteElementStyleRequest(
  viewerId: ViewerId,
  mutateElement: ElementStyleMutation,
): ElementStyleRequest {
  const dataStore = useDataStore();
  const viewerStore = useViewerStore();

  return async (modelId, componentIds, schema, values) => {
    if (componentIds.length === 0) {
      return undefined;
    }
    const block_ids = await dataStore.getMeshComponentsBlockIds(modelId, componentIds);
    if (!block_ids?.length) {
      return undefined;
    }
    const { style, ...params } = values;
    const result = await viewerStore.request(
      // oxlint-disable-next-line no-unsafe-type-assertion, no-unnecessary-type-assertion -- params match the element schema of every component type.
      { schema, params: { viewer_id: viewerId, id: modelId, block_ids, ...params } } as Parameters<
        typeof viewerStore.request
      >[0],
      {
        response_function: async () => {
          await mutateElement(modelId, componentIds, style);
        },
      },
    );
    return result;
  };
}
