import type { ModelId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStyleState } from "@ogw_internal/stores/data_style/state";

export function useModelPointsCommonStyle(viewerId: ViewerId): {
  modelPointsStyle: (modelId: ModelId) => StyleValues;
  mutateModelPointsStyle: (modelId: ModelId, values: StyleValues) => Promise<unknown>;
} {
  const dataStyleState = useDataStyleState(viewerId);

  async function mutateModelPointsStyle(modelId: ModelId, values: StyleValues): Promise<unknown> {
    const result = await dataStyleState.mutateStyle(modelId, {
      points: values,
    });
    return result;
  }

  function modelPointsStyle(modelId: ModelId): StyleValues {
    return dataStyleState.getStyle(modelId).points ?? {};
  }

  return {
    modelPointsStyle,
    mutateModelPointsStyle,
  };
}
