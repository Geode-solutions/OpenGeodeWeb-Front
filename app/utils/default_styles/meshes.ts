import {
  CURVE_EDGES_DEFAULT_COLOR,
  CURVE_EDGES_DEFAULT_WIDTH,
  EDGES_DEFAULT_VISIBILITY,
} from "./constants";
import {
  type MeshCellsStyle,
  type MeshEdgesStyle,
  type MeshPointsStyle,
  type MeshPolygonsStyle,
  type MeshPolyhedraStyle,
  meshCellsDefaultStyle,
  meshEdgesDefaultStyle,
  meshPointsDefaultStyle,
  meshPolygonsDefaultStyle,
  meshPolyhedraDefaultStyle,
} from "./mesh_components";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";

interface PointSetStyle {
  visibility: Visibility;
  points: MeshPointsStyle;
}

interface EdgedCurveStyle extends PointSetStyle {
  edges: MeshEdgesStyle;
}

interface Grid2dStyle extends EdgedCurveStyle {
  cells: MeshCellsStyle;
}

interface Grid3dStyle extends Grid2dStyle {
  polyhedra: MeshPolyhedraStyle;
}

interface SurfaceStyle extends EdgedCurveStyle {
  polygons: MeshPolygonsStyle;
}

interface SolidStyle extends SurfaceStyle {
  polyhedra: MeshPolyhedraStyle;
}

function pointSetDefaultStyle(): PointSetStyle {
  return {
    visibility: true,
    points: meshPointsDefaultStyle(),
  };
}

function edgedCurveDefaultStyle(): EdgedCurveStyle {
  return {
    visibility: true,
    points: meshPointsDefaultStyle(),
    edges: meshEdgesDefaultStyle(
      EDGES_DEFAULT_VISIBILITY,
      CURVE_EDGES_DEFAULT_WIDTH,
      CURVE_EDGES_DEFAULT_COLOR,
    ),
  };
}

function grid2dDefaultStyle(): Grid2dStyle {
  return {
    visibility: true,
    points: meshPointsDefaultStyle(false),
    edges: meshEdgesDefaultStyle(false),
    cells: meshCellsDefaultStyle(),
  };
}

function grid3dDefaultStyle(): Grid3dStyle {
  return {
    visibility: true,
    points: meshPointsDefaultStyle(false),
    edges: meshEdgesDefaultStyle(false),
    cells: meshCellsDefaultStyle(),
    polyhedra: meshPolyhedraDefaultStyle(),
  };
}

function surfaceDefaultStyle(): SurfaceStyle {
  return {
    visibility: true,
    points: meshPointsDefaultStyle(false),
    edges: meshEdgesDefaultStyle(false),
    polygons: meshPolygonsDefaultStyle(),
  };
}

function solidDefaultStyle(): SolidStyle {
  return {
    visibility: true,
    points: meshPointsDefaultStyle(false),
    edges: meshEdgesDefaultStyle(false),
    polygons: meshPolygonsDefaultStyle(),
    polyhedra: meshPolyhedraDefaultStyle(),
  };
}

export {
  meshPointsDefaultStyle,
  meshEdgesDefaultStyle,
  meshCellsDefaultStyle,
  meshPolygonsDefaultStyle,
  meshPolyhedraDefaultStyle,
} from "./mesh_components";
export {
  pointSetDefaultStyle,
  edgedCurveDefaultStyle,
  grid2dDefaultStyle,
  grid3dDefaultStyle,
  surfaceDefaultStyle,
  solidDefaultStyle,
};
