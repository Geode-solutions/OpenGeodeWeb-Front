import {
  DEFAULT_MODEL_COMPONENT_TYPE_COLORS,
  MODEL_DEFAULT_COLOR,
  POINTS_DEFAULT_SIZE,
  SURFACES_DEFAULT_COLOR,
} from "@ogw_front/utils/default_styles/constants";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { ModelComponentType } from "@ogw_front/types/model";
import type { Rgb } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import type { StyleValues } from "@ogw_internal/stores/data_style/types.js";
import { useDataStyleState } from "@ogw_internal/stores/data_style/state";

const RGB_MAX = 255;

// The light view draws opaque models: the alpha is dropped
function rgbOf(color: ColorRGBA): Rgb {
  return [color.red / RGB_MAX, color.green / RGB_MAX, color.blue / RGB_MAX];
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
  return useDataStyleState().getStyle(modelId)[`${type.toLowerCase()}s`] as StyleValues | undefined;
}

// The color the viewer draws a component with: its own, else its type group's, else the model's
// Color of its type, else its type's default
function componentLightColors(
  modelId: ModelId,
  types: Readonly<Record<ModelComponentId, ModelComponentType>>,
): Record<ModelComponentId, Rgb> {
  const dataStyleState = useDataStyleState();
  const colors: Record<ModelComponentId, Rgb> = {};
  for (const [componentId, type] of Object.entries(types)) {
    const color =
      constantOf(dataStyleState.getComponentStyle(modelId, componentId)) ??
      constantOf(dataStyleState.getModelComponentTypeStyle(modelId, type)) ??
      constantOf(modelTypeStyle(modelId, type)) ??
      DEFAULT_MODEL_COMPONENT_TYPE_COLORS[type] ??
      MODEL_DEFAULT_COLOR;
    colors[componentId] = rgbOf(color);
  }
  return colors;
}

// The bounding box shown before the detail stands for the model's surfaces
function modelBoxLightColor(modelId: ModelId): Rgb {
  return rgbOf(constantOf(modelTypeStyle(modelId, "Surface")) ?? SURFACES_DEFAULT_COLOR);
}

// The viewer draws a model's corners with the model's points size
function modelLightPointSize(modelId: ModelId): number {
  const size = useDataStyleState().getStyle(modelId).points?.size;
  return typeof size === "number" ? size : POINTS_DEFAULT_SIZE;
}

export { componentLightColors, constantOf, modelBoxLightColor, modelLightPointSize, rgbOf };
