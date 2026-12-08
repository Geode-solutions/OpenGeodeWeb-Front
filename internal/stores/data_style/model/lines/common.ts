import type { LineId, ModelId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import merge from "lodash/merge";
import { useDataStyleState } from "@ogw_internal/stores/data_style/state";
import { useModelCommonStyle } from "@ogw_internal/stores/data_style/model/common";

export function useModelLinesCommonStyle(viewerId: ViewerId): {
  modelLinesStyle: (modelId: ModelId) => StyleValues;
  modelLineStyle: (modelId: ModelId, line_id?: LineId) => StyleValues;
  modelLineColoring: (modelId: ModelId, line_id?: LineId) => StyleValues;
  mutateModelLinesColoring: (
    modelId: ModelId,
    lines_ids: LineId[],
    values: StyleValues,
  ) => Promise<void>;
  mutateModelLinesTypeColoring: (modelId: ModelId, values: StyleValues) => Promise<void>;
} {
  const dataStyleState = useDataStyleState(viewerId);
  const modelCommonStyle = useModelCommonStyle(viewerId);

  function modelLinesStyle(modelId: ModelId): StyleValues {
    return dataStyleState.getStyle(modelId).lines ?? {};
  }

  function modelComponentTypeLinesStyle(modelId: ModelId): StyleValues {
    const defaultStyle = modelLinesStyle(modelId);
    const typeStyle = dataStyleState.getModelComponentTypeStyle(modelId, "Line");
    return merge({}, defaultStyle, typeStyle);
  }

  function modelLineStyle(modelId: ModelId, line_id?: LineId): StyleValues {
    if (line_id === undefined) {
      return modelComponentTypeLinesStyle(modelId);
    }
    const typeStyle = modelComponentTypeLinesStyle(modelId);
    const individualStyle = dataStyleState.getComponentStyle(modelId, line_id);
    return merge({}, typeStyle, individualStyle);
  }

  function modelLineColoring(modelId: ModelId, line_id?: LineId): StyleValues {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    return modelLineStyle(modelId, line_id).coloring as StyleValues;
  }

  async function mutateModelLinesColoring(
    modelId: ModelId,
    lines_ids: LineId[],
    values: StyleValues,
  ): Promise<void> {
    await modelCommonStyle.mutateComponentStyles(modelId, lines_ids, {
      coloring: values,
    });
  }

  async function mutateModelLinesTypeColoring(
    modelId: ModelId,
    values: StyleValues,
  ): Promise<void> {
    await modelCommonStyle.mutateModelComponentTypeStyle(modelId, "Line", {
      coloring: values,
    });
  }

  return {
    modelLinesStyle,
    modelLineStyle,
    modelLineColoring,
    mutateModelLinesColoring,
    mutateModelLinesTypeColoring,
  };
}
