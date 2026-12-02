import type { ModelId, SurfaceId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import merge from "lodash/merge";
import { useDataStyleState } from "@ogw_internal/stores/data_style/state";
import { useModelCommonStyle } from "@ogw_internal/stores/data_style/model/common";

interface UseModelSurfacesCommonStyleReturn {
  modelSurfacesStyle: (modelId: ModelId) => StyleValues;
  modelSurfaceStyle: (modelId: ModelId, surface_id?: SurfaceId) => StyleValues;
  modelSurfaceColoring: (modelId: ModelId, surface_id?: SurfaceId) => StyleValues;
  mutateModelSurfacesColoring: (
    modelId: ModelId,
    surfaces_ids: readonly SurfaceId[],
    values: StyleValues,
  ) => Promise<void>;
  mutateModelSurfacesTypeColoring: (modelId: ModelId, values: StyleValues) => Promise<void>;
}

export function useModelSurfacesCommonStyle(viewerId: ViewerId): UseModelSurfacesCommonStyleReturn {
  const dataStyleState = useDataStyleState(viewerId);
  const modelCommonStyle = useModelCommonStyle(viewerId);

  function modelSurfacesStyle(modelId: ModelId): StyleValues {
    return dataStyleState.getStyle(modelId).surfaces ?? {};
  }

  function modelComponentTypeSurfacesStyle(modelId: ModelId): StyleValues {
    const defaultStyle = modelSurfacesStyle(modelId);
    const typeStyle = dataStyleState.getModelComponentTypeStyle(modelId, "Surface");
    return merge({}, defaultStyle, typeStyle);
  }

  function modelSurfaceStyle(modelId: ModelId, surface_id?: SurfaceId): StyleValues {
    if (surface_id === undefined) {
      return modelComponentTypeSurfacesStyle(modelId);
    }
    const typeStyle = modelComponentTypeSurfacesStyle(modelId);
    const individualStyle = dataStyleState.getComponentStyle(modelId, surface_id);
    return merge({}, typeStyle, individualStyle);
  }

  function modelSurfaceColoring(modelId: ModelId, surface_id?: SurfaceId): StyleValues {
    // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
    return modelSurfaceStyle(modelId, surface_id).coloring as StyleValues;
  }

  async function mutateModelSurfacesColoring(
    modelId: ModelId,
    surfaces_ids: readonly SurfaceId[],
    values: StyleValues,
  ): Promise<void> {
    await modelCommonStyle.mutateComponentStyles(modelId, [...surfaces_ids], {
      coloring: values,
    });
  }

  async function mutateModelSurfacesTypeColoring(
    modelId: ModelId,
    values: StyleValues,
  ): Promise<void> {
    await modelCommonStyle.mutateModelComponentTypeStyle(modelId, "Surface", {
      coloring: values,
    });
  }

  return {
    modelSurfacesStyle,
    modelSurfaceStyle,
    modelSurfaceColoring,
    mutateModelSurfacesColoring,
    mutateModelSurfacesTypeColoring,
  };
}
