import type { AttributeName, ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { ColoringType } from "@ogw_front/types/attribute";
import type { ModelComponentType } from "@ogw_front/types/model";

interface AttributeConfig {
  name: AttributeName | undefined;
  storedConfigs: Record<AttributeName, unknown>;
}

// How a component of a data is colored: by a constant color or by the attribute of its vertices
interface ComponentColoring {
  active: ColoringType;
  constant: ColorRGBA;
  vertex: AttributeConfig;
}

// Mesh
const MESH_DEFAULT_ACTIVE_COLORING = "constant";
const POINTS_DEFAULT_VISIBILITY = true;
const POINTS_DEFAULT_SIZE = 10;
const POINTS_DEFAULT_COLOR: ColorRGBA = { red: 20, green: 20, blue: 20, alpha: 1 };
const EDGES_DEFAULT_VISIBILITY = true;
const EDGES_DEFAULT_WIDTH = 1;
// Thin translucent wireframe: shows the mesh without hiding the colors under it
const EDGES_DEFAULT_COLOR: ColorRGBA = { red: 20, green: 20, blue: 20, alpha: 0.25 };
// Edges are the geometry of a curve, not a wireframe drawn over it: they keep a bold opaque stroke
const CURVE_EDGES_DEFAULT_WIDTH = 2;
const CURVE_EDGES_DEFAULT_COLOR: ColorRGBA = { red: 20, green: 20, blue: 20, alpha: 1 };
const CELLS_DEFAULT_VISIBILITY = true;
const CELLS_DEFAULT_COLOR: ColorRGBA = { red: 255, green: 255, blue: 255, alpha: 1 };
const POLYGONS_DEFAULT_VISIBILITY = true;
const POLYGONS_DEFAULT_COLOR: ColorRGBA = { red: 255, green: 255, blue: 255, alpha: 1 };
const POLYHEDRA_DEFAULT_VISIBILITY = true;
const POLYHEDRA_DEFAULT_COLOR: ColorRGBA = { red: 255, green: 255, blue: 255, alpha: 1 };

// Model
const MODEL_DEFAULT_COLOR: ColorRGBA = { red: 255, green: 255, blue: 255, alpha: 1 };
const MODEL_DEFAULT_ACTIVE_COLORING = "constant";

const CORNERS_DEFAULT_VISIBILITY = true;
const CORNERS_DEFAULT_COLOR: ColorRGBA = { red: 20, green: 20, blue: 20, alpha: 1 };
const CORNERS_DEFAULT_ACTIVE_COLORING = "constant";
const LINES_DEFAULT_VISIBILITY = true;
const LINES_DEFAULT_COLOR: ColorRGBA = { red: 20, green: 20, blue: 20, alpha: 1 };
const LINES_DEFAULT_ACTIVE_COLORING = "constant";
const SURFACES_DEFAULT_VISIBILITY = true;
const SURFACES_DEFAULT_COLOR: ColorRGBA = { red: 255, green: 255, blue: 255, alpha: 1 };
const SURFACES_DEFAULT_ACTIVE_COLORING = "constant";
// The surfaces of a BRep's ModelBoundary collections, see through to its inside
const BOUNDARY_SURFACES_DEFAULT_OPACITY = 0.8;
const BLOCKS_DEFAULT_VISIBILITY = true;
const BLOCKS_DEFAULT_COLOR: ColorRGBA = { red: 255, green: 255, blue: 255, alpha: 1 };
const BLOCKS_DEFAULT_ACTIVE_COLORING = "constant";

const MESH_COMPONENT_TYPES = ["Corner", "Line", "Surface", "Block"];

const DEFAULT_MODEL_COMPONENT_TYPE_COLORS: Record<ModelComponentType, ColorRGBA> = {
  Corner: CORNERS_DEFAULT_COLOR,
  Line: LINES_DEFAULT_COLOR,
  Surface: SURFACES_DEFAULT_COLOR,
  Block: BLOCKS_DEFAULT_COLOR,
};

const DEFAULT_NO_DATA_COLOR: ColorRGBA = { red: 128, green: 128, blue: 128, alpha: 1 };

// Scene
const SCENE_DEFAULT_BACKGROUND_COLOR: ColorRGBA = { red: 180, green: 180, blue: 180, alpha: 1 };
const SCENE_DEFAULT_TEXT_COLOR: ColorRGBA = { red: 0, green: 0, blue: 0, alpha: 1 };
const SCENE_DEFAULT_FONT_FAMILY = "arial";
const SCENE_DEFAULT_ORIENTATION_WIDGET = "axes";

export type { AttributeConfig, ComponentColoring };
export {
  POINTS_DEFAULT_VISIBILITY,
  POINTS_DEFAULT_SIZE,
  POINTS_DEFAULT_COLOR,
  EDGES_DEFAULT_VISIBILITY,
  EDGES_DEFAULT_WIDTH,
  EDGES_DEFAULT_COLOR,
  CURVE_EDGES_DEFAULT_WIDTH,
  CURVE_EDGES_DEFAULT_COLOR,
  CELLS_DEFAULT_VISIBILITY,
  CELLS_DEFAULT_COLOR,
  POLYGONS_DEFAULT_VISIBILITY,
  POLYGONS_DEFAULT_COLOR,
  POLYHEDRA_DEFAULT_VISIBILITY,
  POLYHEDRA_DEFAULT_COLOR,
  CORNERS_DEFAULT_VISIBILITY,
  CORNERS_DEFAULT_COLOR,
  CORNERS_DEFAULT_ACTIVE_COLORING,
  LINES_DEFAULT_VISIBILITY,
  LINES_DEFAULT_COLOR,
  LINES_DEFAULT_ACTIVE_COLORING,
  SURFACES_DEFAULT_VISIBILITY,
  SURFACES_DEFAULT_COLOR,
  SURFACES_DEFAULT_ACTIVE_COLORING,
  BOUNDARY_SURFACES_DEFAULT_OPACITY,
  BLOCKS_DEFAULT_VISIBILITY,
  BLOCKS_DEFAULT_COLOR,
  BLOCKS_DEFAULT_ACTIVE_COLORING,
  MESH_COMPONENT_TYPES,
  DEFAULT_MODEL_COMPONENT_TYPE_COLORS,
  MODEL_DEFAULT_COLOR,
  MESH_DEFAULT_ACTIVE_COLORING,
  MODEL_DEFAULT_ACTIVE_COLORING,
  DEFAULT_NO_DATA_COLOR,
  SCENE_DEFAULT_BACKGROUND_COLOR,
  SCENE_DEFAULT_TEXT_COLOR,
  SCENE_DEFAULT_FONT_FAMILY,
  SCENE_DEFAULT_ORIENTATION_WIDGET,
};
