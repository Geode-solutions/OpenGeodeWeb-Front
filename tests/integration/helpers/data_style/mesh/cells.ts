// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const mesh_cells_schemas = viewer_schemas.opengeodeweb_viewer.mesh.cells;
const mesh_points_schemas = viewer_schemas.opengeodeweb_viewer.mesh.points;
const file_name = "test.og_rgd2d";
const geode_object = "RegularGrid2D";
const MINIMUM_RANGE = 10;
const MAXIMUM_RANGE = 20;
const range: [number, number] = [MINIMUM_RANGE, MAXIMUM_RANGE];
const default_vertex_attribute = { name: "points", item: 0, range };
const default_cell_attribute = { name: "RGB_data", item: 0, range };

function requireDefined<Value>(value: Value | undefined): Value {
  if (value === undefined) {
    throw new Error("Expected a defined stored config value");
  }
  return value;
}

export {
  MAXIMUM_RANGE,
  MINIMUM_RANGE,
  default_cell_attribute,
  default_vertex_attribute,
  file_name,
  geode_object,
  mesh_cells_schemas,
  mesh_points_schemas,
  range,
  requireDefined,
};
