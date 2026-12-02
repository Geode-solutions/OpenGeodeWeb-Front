import type { CornerId, ModelId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import merge from "lodash/merge";
import { useDataStyleState } from "@ogw_internal/stores/data_style/state";
import { useModelCommonStyle } from "@ogw_internal/stores/data_style/model/common";

export function useModelCornersCommonStyle(viewerId: ViewerId): {
  modelCornersStyle: (modelId: ModelId) => StyleValues;
  modelCornerStyle: (modelId: ModelId, corner_id?: CornerId) => StyleValues;
  modelCornerColoring: (modelId: ModelId, corner_id?: CornerId) => StyleValues;
  mutateModelCornersColoring: (
    modelId: ModelId,
    corners_ids: CornerId[],
    values: StyleValues,
  ) => Promise<void>;
  mutateModelCornersTypeColoring: (modelId: ModelId, values: StyleValues) => Promise<void>;
} {
  const dataStyleState = useDataStyleState(viewerId);
  const modelCommonStyle = useModelCommonStyle(viewerId);

  function modelCornersStyle(modelId: ModelId): StyleValues {
    const { corners } = dataStyleState.getStyle(modelId);
    if (corners === undefined) {
      return {};
    }
    return corners;
  }

  function modelComponentTypeCornersStyle(modelId: ModelId): StyleValues {
    const defaultStyle = modelCornersStyle(modelId);
    const typeStyle = dataStyleState.getModelComponentTypeStyle(modelId, "Corner");
    return merge({}, defaultStyle, typeStyle);
  }

  function modelCornerStyle(modelId: ModelId, corner_id?: CornerId): StyleValues {
    if (corner_id === undefined) {
      return modelComponentTypeCornersStyle(modelId);
    }
    const typeStyle = modelComponentTypeCornersStyle(modelId);
    const individualStyle = dataStyleState.getComponentStyle(modelId, corner_id);
    return merge({}, typeStyle, individualStyle);
  }

  function modelCornerColoring(modelId: ModelId, corner_id?: CornerId): StyleValues {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring is a StyleValues sub-object stored under a StyleValues index signature.
    return modelCornerStyle(modelId, corner_id).coloring as StyleValues;
  }

  async function mutateModelCornersColoring(
    modelId: ModelId,
    corners_ids: CornerId[],
    values: StyleValues,
  ): Promise<void> {
    await modelCommonStyle.mutateComponentStyles(modelId, corners_ids, {
      coloring: values,
    });
  }

  async function mutateModelCornersTypeColoring(
    modelId: ModelId,
    values: StyleValues,
  ): Promise<void> {
    await modelCommonStyle.mutateModelComponentTypeStyle(modelId, "Corner", {
      coloring: values,
    });
  }

  return {
    modelCornersStyle,
    modelCornerStyle,
    modelCornerColoring,
    mutateModelCornersColoring,
    mutateModelCornersTypeColoring,
  };
}
