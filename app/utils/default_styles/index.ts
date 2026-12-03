import {
  SCENE_DEFAULT_BACKGROUND_COLOR,
  SCENE_DEFAULT_FONT_FAMILY,
  SCENE_DEFAULT_ORIENTATION_WIDGET,
  SCENE_DEFAULT_TEXT_COLOR,
} from "./constants";
import {
  brepDefaultStyle,
  crossSectionDefaultStyle,
  implicitCrossSectionDefaultStyle,
  implicitStructuralModelDefaultStyle,
  sectionDefaultStyle,
  structuralModelDefaultStyle,
} from "./models";
import {
  edgedCurveDefaultStyle,
  grid2dDefaultStyle,
  grid3dDefaultStyle,
  pointSetDefaultStyle,
  solidDefaultStyle,
  surfaceDefaultStyle,
} from "./meshes";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import type { SceneStyle } from "@ogw_internal/stores/data_style/remote/types";
import { imageDefaultStyle } from "./images";

function default_styles(): Partial<Record<GeodeObjectType, unknown>> {
  return {
    BRep: brepDefaultStyle(),
    CrossSection: crossSectionDefaultStyle(),
    EdgedCurve2D: edgedCurveDefaultStyle(),
    EdgedCurve3D: edgedCurveDefaultStyle(),
    Graph: {},
    HybridSolid3D: solidDefaultStyle(),
    ImplicitCrossSection: implicitCrossSectionDefaultStyle(),
    ImplicitStructuralModel: implicitStructuralModelDefaultStyle(),
    LightRegularGrid2D: grid2dDefaultStyle(),
    LightRegularGrid3D: grid3dDefaultStyle(),
    PointSet2D: pointSetDefaultStyle(),
    PointSet3D: pointSetDefaultStyle(),
    PolygonalSurface2D: surfaceDefaultStyle(),
    PolygonalSurface3D: surfaceDefaultStyle(),
    PolyhedralSolid3D: solidDefaultStyle(),
    RasterImage2D: imageDefaultStyle(),
    RasterImage3D: imageDefaultStyle(),
    RegularGrid2D: grid2dDefaultStyle(),
    RegularGrid3D: grid3dDefaultStyle(),
    Section: sectionDefaultStyle(),
    StructuralModel: structuralModelDefaultStyle(),
    TetrahedralSolid3D: solidDefaultStyle(),
    TriangulatedSurface2D: surfaceDefaultStyle(),
    TriangulatedSurface3D: surfaceDefaultStyle(),
    VertexSet: {},
  };
}

function getDefaultStyle(type: GeodeObjectType): unknown {
  const styles = default_styles();
  return styles[type];
}

interface SceneColors {
  background?: ColorRGBA;
  text?: ColorRGBA;
}

// The app's own scene colors (`ogwFront.sceneColors` in app.config.ts), set at startup by plugins/scene_colors.ts.
// They only shape a new or reset scene style: a saved scene style, or a color the user picked, is kept as is.
let appSceneColors: SceneColors = {};

function setSceneColors(colors: SceneColors): void {
  appSceneColors = colors;
}

function getSceneColors(): Readonly<SceneColors> {
  return appSceneColors;
}

function getDefaultSceneStyle(): SceneStyle {
  const background = appSceneColors.background ?? SCENE_DEFAULT_BACKGROUND_COLOR;
  const text = appSceneColors.text ?? SCENE_DEFAULT_TEXT_COLOR;
  return {
    id: "scene",
    background_color: { ...background },
    text: { color: { ...text }, font_family: SCENE_DEFAULT_FONT_FAMILY },
    orientation_widget: SCENE_DEFAULT_ORIENTATION_WIDGET,
  };
}

export { DEFAULT_MODEL_COMPONENT_TYPE_STYLES } from "./models";
export {
  MESH_COMPONENT_TYPES,
  DEFAULT_MODEL_COMPONENT_TYPE_COLORS,
  MODEL_DEFAULT_COLOR,
  MODEL_DEFAULT_ACTIVE_COLORING,
  DEFAULT_NO_DATA_COLOR,
} from "./constants";
export { getDefaultSceneStyle, getDefaultStyle, getSceneColors, setSceneColors };
export type { SceneColors };
