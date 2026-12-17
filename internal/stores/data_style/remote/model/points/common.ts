import type { ModelId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";

export function useRemoteModelPointsCommonStyle(viewerId: ViewerId): {
  modelPointsRemoteStyle: (modelId: ModelId) => StyleValues;
  mutateModelPointsRemoteStyle: (modelId: ModelId, values: StyleValues) => Promise<unknown>;
} {
  const dataStyleState = useRemoteDataStyleState(viewerId);

  async function mutateModelPointsRemoteStyle(
    modelId: ModelId,
    values: StyleValues,
  ): Promise<unknown> {
    const result = await dataStyleState.mutateStyle(modelId, {
      points: values,
    });
    return result;
  }

  function modelPointsRemoteStyle(modelId: ModelId): StyleValues {
    return dataStyleState.getStyle(modelId).points ?? {};
  }

  return {
    modelPointsRemoteStyle,
    mutateModelPointsRemoteStyle,
  };
}
