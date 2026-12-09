import {
  newInstance as newPolyData,
  type vtkPolyData,
} from "@kitware/vtk.js/Common/DataModel/PolyData";

const COORDINATES = 3;
const CELL_KINDS = ["Verts", "Lines", "Strips", "Polys"] as const;

type CellKind = (typeof CELL_KINDS)[number];

// The cells of every polydata of one kind, copied once, their point ids shifted past the points merged before
function mergedCells(
  sources: readonly vtkPolyData[],
  kind: CellKind,
  pointOffsets: readonly number[],
): Uint32Array {
  const cellArrays = sources.map((source) => source[`get${kind}`]().getData());
  const merged = new Uint32Array(cellArrays.reduce((total, cells) => total + cells.length, 0));
  let offset = 0;
  for (const [sourceIndex, cells] of cellArrays.entries()) {
    merged.set(cells, offset);
    const pointOffset = pointOffsets[sourceIndex] ?? 0;
    const end = offset + cells.length;
    let index = offset;
    while (index < end) {
      const size = merged[index] ?? 0;
      for (let point = index + 1; point <= index + size; point += 1) {
        merged[point] = (merged[point] ?? 0) + pointOffset;
      }
      index += size + 1;
    }
    offset = end;
  }
  return merged;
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
    merged[`get${kind}`]().setData(mergedCells(sources, kind, pointOffsets));
  }
  return merged;
}

export { mergePolydata };
