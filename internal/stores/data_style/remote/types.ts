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

// The choices of the scene menu: the types and the user settings schema are both built from them
const SCENE_FONT_FAMILIES = ["arial", "courier", "times"] as const;
const SCENE_ORIENTATION_WIDGETS = ["axes", "compass"] as const;

type SceneFontFamily = (typeof SCENE_FONT_FAMILIES)[number];
type SceneOrientationWidget = (typeof SCENE_ORIENTATION_WIDGETS)[number];

interface SceneStyle {
  id: "scene";
  background_color: ColorRGBA;
  text: {
    color: ColorRGBA;
    font_family: SceneFontFamily;
  };
  orientation_widget: SceneOrientationWidget;
}

export type {
  ModelComponentStyle,
  ModelComponentTypeStyle,
  ObjectStyle,
  SceneFontFamily,
  SceneOrientationWidget,
  SceneStyle,
  StyleValues,
};
export { SCENE_FONT_FAMILIES, SCENE_ORIENTATION_WIDGETS };
