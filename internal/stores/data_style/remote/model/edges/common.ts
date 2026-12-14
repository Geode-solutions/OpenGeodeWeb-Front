import type { ModelId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";

export function useRemoteModelEdgesCommonStyle(viewerId: ViewerId): {
  modelEdgesRemoteStyle: (modelId: ModelId) => StyleValues;
  mutateModelEdgesRemoteStyle: (modelId: ModelId, values: StyleValues) => Promise<ModelId>;
} {
  const dataStyleState = useRemoteDataStyleState(viewerId);

  async function mutateModelEdgesRemoteStyle(
    modelId: ModelId,
    values: StyleValues,
  ): Promise<ModelId> {
    const result = await dataStyleState.mutateStyle(modelId, {
      edges: values,
    });
    return result;
  }

  function modelEdgesRemoteStyle(modelId: ModelId): StyleValues {
    const { edges } = dataStyleState.getStyle(modelId);
    if (edges === undefined) {
      return {};
    }
    return edges;
  }

  return {
    modelEdgesRemoteStyle,
    mutateModelEdgesRemoteStyle,
  };
}
