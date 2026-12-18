import type { CornerId, ModelId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import merge from "lodash/merge";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useRemoteModelCommonStyle } from "@ogw_internal/stores/data_style/remote/model/common";

export function useRemoteModelCornersCommonStyle(viewerId: ViewerId): {
  modelCornersRemoteStyle: (modelId: ModelId) => StyleValues;
  modelCornerRemoteStyle: (modelId: ModelId, corner_id?: CornerId) => StyleValues;
  modelCornerRemoteColoring: (modelId: ModelId, corner_id?: CornerId) => StyleValues;
  mutateModelCornersRemoteColoring: (
    modelId: ModelId,
    corners_ids: CornerId[],
    values: StyleValues,
  ) => Promise<void>;
  mutateModelCornersRemoteTypeColoring: (modelId: ModelId, values: StyleValues) => Promise<void>;
} {
  const dataStyleState = useRemoteDataStyleState(viewerId);
  const modelCommonStyle = useRemoteModelCommonStyle(viewerId);

  function modelCornersRemoteStyle(modelId: ModelId): StyleValues {
    const { corners } = dataStyleState.getStyle(modelId);
    if (corners === undefined) {
      return {};
    }
    return corners;
  }

  function modelComponentTypeCornersRemoteStyle(modelId: ModelId): StyleValues {
    const defaultStyle = modelCornersRemoteStyle(modelId);
    const typeStyle = dataStyleState.getModelComponentTypeRemoteStyle(modelId, "Corner");
    return merge({}, defaultStyle, typeStyle);
  }

  function modelCornerRemoteStyle(modelId: ModelId, corner_id?: CornerId): StyleValues {
    if (corner_id === undefined) {
      return modelComponentTypeCornersRemoteStyle(modelId);
    }
    const typeStyle = modelComponentTypeCornersRemoteStyle(modelId);
    const individualStyle = dataStyleState.getComponentStyle(modelId, corner_id);
    return merge({}, typeStyle, individualStyle);
  }

  function modelCornerRemoteColoring(modelId: ModelId, corner_id?: CornerId): StyleValues {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring is a StyleValues sub-object stored under a StyleValues index signature.
    return modelCornerRemoteStyle(modelId, corner_id).coloring as StyleValues;
  }

  async function mutateModelCornersRemoteColoring(
    modelId: ModelId,
    corners_ids: CornerId[],
    values: StyleValues,
  ): Promise<void> {
    await modelCommonStyle.mutateComponentStyles(modelId, corners_ids, {
      coloring: values,
    });
  }

  async function mutateModelCornersRemoteTypeColoring(
    modelId: ModelId,
    values: StyleValues,
  ): Promise<void> {
    await modelCommonStyle.mutateModelComponentTypeRemoteStyle(modelId, "Corner", {
      coloring: values,
    });
  }

  return {
    modelCornersRemoteStyle,
    modelCornerRemoteStyle,
    modelCornerRemoteColoring,
    mutateModelCornersRemoteColoring,
    mutateModelCornersRemoteTypeColoring,
  };
}
