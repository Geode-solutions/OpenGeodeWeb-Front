import type { AttributeName, ColorRGBA, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { AttributeTimeStep, TimeStepKey } from "@ogw_front/types/attribute";
import type { DataIdentified, ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { ModelComponentType } from "@ogw_front/types/model";

type StyleValues = Record<string, unknown>;

interface ObjectStyle extends DataIdentified {
  visibility?: Visibility;
  color?: unknown;
  points?: StyleValues;
  edges?: StyleValues;
  cells?: StyleValues;
  polygons?: StyleValues;
  polyhedra?: StyleValues;
  corners?: StyleValues;
  lines?: StyleValues;
  surfaces?: StyleValues;
  blocks?: StyleValues;
  attributes?: StyleValues;
  timeSteps?: Record<TimeStepKey, Record<AttributeName, AttributeTimeStep>>;
  [key: string]: unknown;
}

interface ModelComponentTypeStyle extends StyleValues {
  id_model: ModelId;
  type: ModelComponentType;
}

interface ModelComponentStyle extends StyleValues {
  id_model: ModelId;
  id_component: ModelComponentId;
}

type ViewerFontFamily = "arial" | "courier" | "times";
type ViewerOrientationWidget = "axes" | "compass";

interface ViewerStyle {
  id: "scene";
  background_color: ColorRGBA;
  text: {
    color: ColorRGBA;
    font_family: ViewerFontFamily;
  };
  orientation_widget: ViewerOrientationWidget;
}

export type {
  ModelComponentStyle,
  ModelComponentTypeStyle,
  ObjectStyle,
  ViewerFontFamily,
  ViewerOrientationWidget,
  ViewerStyle,
  StyleValues,
};
export type { ViewerId } from "@ogw_front/types/identifiers";
