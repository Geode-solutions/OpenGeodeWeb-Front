import type { LineId, ModelId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import merge from "lodash/merge";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useRemoteModelCommonStyle } from "@ogw_internal/stores/data_style/remote/model/common";

export function useRemoteModelLinesCommonStyle(viewerId: ViewerId): {
  modelLinesRemoteStyle: (modelId: ModelId) => StyleValues;
  modelLineRemoteStyle: (modelId: ModelId, line_id?: LineId) => StyleValues;
  modelLineRemoteColoring: (modelId: ModelId, line_id?: LineId) => StyleValues;
  mutateModelLinesRemoteColoring: (
    modelId: ModelId,
    lines_ids: LineId[],
    values: StyleValues,
  ) => Promise<void>;
  mutateModelLinesRemoteTypeColoring: (modelId: ModelId, values: StyleValues) => Promise<void>;
} {
  const dataStyleState = useRemoteDataStyleState(viewerId);
  const modelCommonStyle = useRemoteModelCommonStyle(viewerId);

  function modelLinesRemoteStyle(modelId: ModelId): StyleValues {
    return dataStyleState.getStyle(modelId).lines ?? {};
  }

  function modelComponentTypeLinesRemoteStyle(modelId: ModelId): StyleValues {
    const defaultStyle = modelLinesRemoteStyle(modelId);
    const typeStyle = dataStyleState.getModelComponentTypeRemoteStyle(modelId, "Line");
    return merge({}, defaultStyle, typeStyle);
  }

  function modelLineRemoteStyle(modelId: ModelId, line_id?: LineId): StyleValues {
    if (line_id === undefined) {
      return modelComponentTypeLinesRemoteStyle(modelId);
    }
    const typeStyle = modelComponentTypeLinesRemoteStyle(modelId);
    const individualStyle = dataStyleState.getComponentStyle(modelId, line_id);
    return merge({}, typeStyle, individualStyle);
  }

  function modelLineRemoteColoring(modelId: ModelId, line_id?: LineId): StyleValues {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    return modelLineRemoteStyle(modelId, line_id).coloring as StyleValues;
  }

  async function mutateModelLinesRemoteColoring(
    modelId: ModelId,
    lines_ids: LineId[],
    values: StyleValues,
  ): Promise<void> {
    await modelCommonStyle.mutateComponentStyles(modelId, lines_ids, {
      coloring: values,
    });
  }

  async function mutateModelLinesRemoteTypeColoring(
    modelId: ModelId,
    values: StyleValues,
  ): Promise<void> {
    await modelCommonStyle.mutateModelComponentTypeRemoteStyle(modelId, "Line", {
      coloring: values,
    });
  }

  return {
    modelLinesRemoteStyle,
    modelLineRemoteStyle,
    modelLineRemoteColoring,
    mutateModelLinesRemoteColoring,
    mutateModelLinesRemoteTypeColoring,
  };
}
