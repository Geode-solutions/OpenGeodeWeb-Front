import type { ModelId } from "@ogw_front/types/identifiers";
import type { SceneId } from "@ogw_internal/stores/scenes/types";
import type { StyleValues } from "@ogw_internal/stores/data_style/types.js";
import { useDataStyleState } from "@ogw_internal/stores/data_style/state";

export function useModelPointsCommonStyle(sceneId: SceneId): {
  modelPointsStyle: (modelId: ModelId) => StyleValues;
  mutateModelPointsStyle: (modelId: ModelId, values: StyleValues) => Promise<unknown>;
} {
  const dataStyleState = useDataStyleState(sceneId);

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
