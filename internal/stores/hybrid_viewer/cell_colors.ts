import type { ColorRGB } from "@geode/opengeodeweb-viewer/schema_types";
import type { HybridPart } from "./vtk_types";

const CHANNELS = 3;

// The cell ids [start, end) of one part in the merged polydata
type CellRange = [number, number];

type WritableColors = Record<number, number>;

// VTK numbers the cells of a polydata verts, lines, polys, then strips, each kind part by part
// As the merge concatenates them
const CELL_ID_ORDER = ["Verts", "Lines", "Polys", "Strips"] as const;

function cellRanges(parts: readonly HybridPart[]): { ranges: CellRange[][]; cellCount: number } {
  const ranges: CellRange[][] = parts.map(() => []);
  let cellCount = 0;
  for (const kind of CELL_ID_ORDER) {
    for (const [index, part] of parts.entries()) {
      const count = part.polydata[`get${kind}`]().getNumberOfCells();
      if (count > 0) {
        ranges[index]?.push([cellCount, cellCount + count]);
      }
      cellCount += count;
    }
  }
  return { ranges, cellCount };
}

function fillRanges(colors: WritableColors, ranges: readonly CellRange[], color: ColorRGB): void {
  const channels = [color.red, color.green, color.blue];
  for (const [start, end] of ranges) {
    for (let cell = start; cell < end; cell += 1) {
      for (const [channel, value] of channels.entries()) {
        colors[cell * CHANNELS + channel] = value;
      }
    }
  }
}

// One 0-255 RGB triple per cell of the merged parts, and the cell ranges of each part
function buildCellColors(parts: readonly HybridPart[]): {
  colors: Uint8Array;
  ranges: CellRange[][];
} {
  const { ranges, cellCount } = cellRanges(parts);
  const colors = new Uint8Array(cellCount * CHANNELS);
  for (const [index, part] of parts.entries()) {
    fillRanges(colors, ranges[index] ?? [], part.color);
  }
  return { colors, ranges };
}

export { CHANNELS, buildCellColors, fillRanges };
export type { CellRange };
