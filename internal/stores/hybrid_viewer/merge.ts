import {
  newInstance as newPolyData,
  type vtkPolyData,
} from "@kitware/vtk.js/Common/DataModel/PolyData";

const COORDINATES = 3;
const CELL_KINDS = ["Verts", "Lines", "Strips", "Polys"] as const;

type CellKind = (typeof CELL_KINDS)[number];

function cellsOf(polydata: vtkPolyData, kind: CellKind): Uint32Array {
  return Uint32Array.from(polydata[`get${kind}`]().getData());
}

// The cells of one polydata, their point ids shifted past the points merged before it
function shiftedCells(cells: Uint32Array, pointOffset: number): Uint32Array {
  const shifted = Uint32Array.from(cells);
  let index = 0;
  while (index < shifted.length) {
    const size = shifted[index] ?? 0;
    for (let point = index + 1; point <= index + size; point += 1) {
      shifted[point] = (shifted[point] ?? 0) + pointOffset;
    }
    index += size + 1;
  }
  return shifted;
}

function concatenated(arrays: readonly Uint32Array[]): Uint32Array {
  const result = new Uint32Array(arrays.reduce((total, array) => total + array.length, 0));
  let offset = 0;
  for (const array of arrays) {
    result.set(array, offset);
    offset += array.length;
  }
  return result;
}

// One polydata with the points and cells of all the given ones, drawn by a single actor.
// Always a new polydata with its own points: stretching it leaves the sources untouched.
function mergePolydata(sources: readonly vtkPolyData[]): vtkPolyData {
  const pointOffsets: number[] = [];
  let pointCount = 0;
  for (const source of sources) {
    pointOffsets.push(pointCount);
    pointCount += source.getPoints().getNumberOfPoints();
  }
  const points = new Float64Array(pointCount * COORDINATES);
  for (const [index, source] of sources.entries()) {
    points.set(source.getPoints().getData(), (pointOffsets[index] ?? 0) * COORDINATES);
  }
  const merged = newPolyData();
  merged.getPoints().setData(points, COORDINATES);
  for (const kind of CELL_KINDS) {
    merged[`get${kind}`]().setData(
      concatenated(
        sources.map((source, index) =>
          shiftedCells(cellsOf(source, kind), pointOffsets[index] ?? 0),
        ),
      ),
    );
  }
  return merged;
}

export { CELL_KINDS, mergePolydata };
