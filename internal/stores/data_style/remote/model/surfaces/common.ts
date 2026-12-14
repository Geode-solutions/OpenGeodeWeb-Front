import type { ModelId, SurfaceId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import merge from "lodash/merge";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useRemoteModelCommonStyle } from "@ogw_internal/stores/data_style/remote/model/common";

interface UseModelSurfacesCommonStyleReturn {
  modelSurfacesRemoteStyle: (modelId: ModelId) => StyleValues;
  modelSurfaceRemoteStyle: (modelId: ModelId, surface_id?: SurfaceId) => StyleValues;
  modelSurfaceRemoteColoring: (modelId: ModelId, surface_id?: SurfaceId) => StyleValues;
  mutateModelSurfacesRemoteColoring: (
    modelId: ModelId,
    surfaces_ids: readonly SurfaceId[],
    values: StyleValues,
  ) => Promise<void>;
  mutateModelSurfacesRemoteTypeColoring: (modelId: ModelId, values: StyleValues) => Promise<void>;
}

export function useRemoteModelSurfacesCommonStyle(
  viewerId: ViewerId,
): UseModelSurfacesCommonStyleReturn {
  const dataStyleState = useRemoteDataStyleState(viewerId);
  const modelCommonStyle = useRemoteModelCommonStyle(viewerId);

  function modelSurfacesRemoteStyle(modelId: ModelId): StyleValues {
    return dataStyleState.getStyle(modelId).surfaces ?? {};
  }

  function modelComponentTypeSurfacesRemoteStyle(modelId: ModelId): StyleValues {
    const defaultStyle = modelSurfacesRemoteStyle(modelId);
    const typeStyle = dataStyleState.getModelComponentTypeRemoteStyle(modelId, "Surface");
    return merge({}, defaultStyle, typeStyle);
  }

  function modelSurfaceRemoteStyle(modelId: ModelId, surface_id?: SurfaceId): StyleValues {
    if (surface_id === undefined) {
      return modelComponentTypeSurfacesRemoteStyle(modelId);
    }
    const typeStyle = modelComponentTypeSurfacesRemoteStyle(modelId);
    const individualStyle = dataStyleState.getComponentStyle(modelId, surface_id);
    return merge({}, typeStyle, individualStyle);
  }

  function modelSurfaceRemoteColoring(modelId: ModelId, surface_id?: SurfaceId): StyleValues {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    return modelSurfaceRemoteStyle(modelId, surface_id).coloring as StyleValues;
  }

  async function mutateModelSurfacesRemoteColoring(
    modelId: ModelId,
    surfaces_ids: readonly SurfaceId[],
    values: StyleValues,
  ): Promise<void> {
    await modelCommonStyle.mutateComponentStyles(modelId, [...surfaces_ids], {
      coloring: values,
    });
  }

  async function mutateModelSurfacesRemoteTypeColoring(
    modelId: ModelId,
    values: StyleValues,
  ): Promise<void> {
    await modelCommonStyle.mutateModelComponentTypeRemoteStyle(modelId, "Surface", {
      coloring: values,
    });
  }

  return {
    modelSurfacesRemoteStyle,
    modelSurfaceRemoteStyle,
    modelSurfaceRemoteColoring,
    mutateModelSurfacesRemoteColoring,
    mutateModelSurfacesRemoteTypeColoring,
  };
}
