import type { DataItem } from "@ogw_internal/database/tables/data";
import type { DefaultCRS } from "@geode/opengeodeweb-back/schema_types";
import type vtkPolyData from "@kitware/vtk.js/Common/DataModel/PolyData";

const SCENE_DIMENSION = 3;
const LINE_DIMENSION = 1;

// Its CRSs are all 1D, like a well known by its measured depths: no geographic CRS describes them.
// The default CRS is the 3D one, else the 2D one, else a 1D one
function hasOnly1dCrs(dataItem: Partial<Pick<DataItem, "default_crs">> | undefined): boolean {
  return dataItem?.default_crs?.dimension === LINE_DIMENSION;
}

// The viewables write the points in one CRS, and each other CRS as a point data array named so
function crsPointsArrayName({ name, dimension }: DefaultCRS): string {
  return `CRS${dimension}D_${name}`;
}

type Coordinates = ReturnType<ReturnType<vtkPolyData["getPoints"]>["getData"]>;

// The points each polydata was read with: shown again for the CRS they are in
const nativePoints = new WeakMap<vtkPolyData, Coordinates>();

// 1D and 2D coordinates lie on the X axis or the XY plane of the scene
function padded(values: Coordinates, components: number): Coordinates {
  if (components === SCENE_DIMENSION) {
    return values;
  }
  const nbPoints = values.length / components;
  const coordinates = new Float64Array(nbPoints * SCENE_DIMENSION);
  for (let point = 0; point < nbPoints; point += 1) {
    for (let axis = 0; axis < components; axis += 1) {
      coordinates[point * SCENE_DIMENSION + axis] = values[point * components + axis] ?? 0;
    }
  }
  return coordinates;
}

// Every viewer sharing the polydata shows the data in the same CRS.
// Without the array of the CRS, it is the one the points were read in
function applyCrsPoints(polydata: vtkPolyData, crs: DefaultCRS): void {
  const points = polydata.getPoints();
  if (!nativePoints.has(polydata)) {
    nativePoints.set(polydata, points.getData());
  }
  const crsPoints = polydata.getPointData().getArrayByName(crsPointsArrayName(crs));
  let coordinates = nativePoints.get(polydata);
  if (crsPoints) {
    coordinates = padded(crsPoints.getData(), crsPoints.getNumberOfComponents());
  }
  if (coordinates === undefined || coordinates === points.getData()) {
    return;
  }
  points.setData(coordinates, SCENE_DIMENSION);
  polydata.modified();
}

export { applyCrsPoints, hasOnly1dCrs };
