import type {
  ColorRGB,
  ColorRGBA,
  EdgeWidth,
  PointSize,
  Visibility,
} from "@geode/opengeodeweb-viewer/schema_types";
import {
  DEFAULT_MODEL_COMPONENT_TYPE_COLORS,
  MODEL_DEFAULT_COLOR,
  POINTS_DEFAULT_SIZE,
  SURFACES_DEFAULT_COLOR,
} from "@ogw_front/utils/default_styles/constants";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { ModelComponentType } from "@ogw_front/types/model";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import { lightColorOf } from "@ogw_internal/stores/data_style/light/attribute_no_data";
import merge from "lodash/merge";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";

// The light view draws opaque models: the alpha is dropped
function rgbOf({ red, green, blue }: ColorRGBA): ColorRGB {
  return { red, green, blue };
}

function constantOf(style: StyleValues | undefined): ColorRGBA | undefined {
  // oxlint-disable-next-line no-unsafe-type-assertion -- coloring shape is defined by the data style schema.
  const coloring = style?.coloring as StyleValues | undefined;
  // oxlint-disable-next-line no-unsafe-type-assertion -- a constant coloring is a ColorRGBA.
  return coloring?.constant as ColorRGBA | undefined;
}

// The model style of a component type, e.g. its "surfaces" for a Surface
function modelTypeStyle(modelId: ModelId, type: ModelComponentType): StyleValues | undefined {
  // oxlint-disable-next-line no-unsafe-type-assertion -- style values are loosely-typed StyleValues records.
  return useRemoteDataStyleState().getStyle(modelId)[`${type.toLowerCase()}s`] as
    | StyleValues
    | undefined;
}

// A component's coloring as the Front reads it: the model's style of its type, its type group's, then its own
function componentColoring(
  modelId: ModelId,
  componentId: ModelComponentId,
  type: ModelComponentType,
): StyleValues {
  const dataStyleState = useRemoteDataStyleState();
  return merge(
    {},
    modelTypeStyle(modelId, type)?.coloring,
    dataStyleState.getModelComponentTypeRemoteStyle(modelId, type).coloring,
    dataStyleState.getComponentStyle(modelId, componentId).coloring,
  );
}

// The color the light view draws a component with: its constant color (its own, else its type group's, else
// The model's color of its type, else its type's default), or the no-data color of the attribute coloring it
function componentLightColors(
  modelId: ModelId,
  types: Readonly<Record<ModelComponentId, ModelComponentType>>,
): Record<ModelComponentId, ColorRGB> {
  const colors: Record<ModelComponentId, ColorRGB> = {};
  for (const [componentId, type] of Object.entries(types)) {
    const color =
      lightColorOf({ coloring: componentColoring(modelId, componentId, type) }) ??
      DEFAULT_MODEL_COMPONENT_TYPE_COLORS[type] ??
      MODEL_DEFAULT_COLOR;
    colors[componentId] = rgbOf(color);
  }
  return colors;
}

// The bounding box shown before the detail stands for the model's surfaces
function modelBoxLightColor(modelId: ModelId): ColorRGB {
  return rgbOf(constantOf(modelTypeStyle(modelId, "Surface")) ?? SURFACES_DEFAULT_COLOR);
}

// The viewer draws a model's corners with the model's points size
function modelLightPointSize(modelId: ModelId): PointSize {
  const size = useRemoteDataStyleState().getStyle(modelId).points?.size;
  return typeof size === "number" ? size : POINTS_DEFAULT_SIZE;
}

// The edges the viewer draws over a model's surfaces and blocks: hidden and one pixel wide until styled
function modelLightEdges(modelId: ModelId): { visibility: Visibility; width: EdgeWidth } {
  const { edges } = useRemoteDataStyleState().getStyle(modelId);
  return {
    visibility: edges?.visibility === true,
    width: typeof edges?.width === "number" ? edges.width : 1,
  };
}

// The points the viewer draws over every component of a model, hidden until shown
function modelLightPointsVisibility(modelId: ModelId): Visibility {
  return useRemoteDataStyleState().getStyle(modelId).points?.visibility === true;
}

export {
  componentLightColors,
  constantOf,
  modelBoxLightColor,
  modelLightEdges,
  modelLightPointSize,
  modelLightPointsVisibility,
  rgbOf,
};
