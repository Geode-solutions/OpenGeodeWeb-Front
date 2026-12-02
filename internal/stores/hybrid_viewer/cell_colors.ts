import type { HybridPart, Rgb } from "./vtk_types";
import { CELL_KINDS } from "./merge";

const CHANNELS = 3;
const RGB_MAX = 255;

// The cell ids [start, end) of one part in the merged polydata
type CellRange = [number, number];

type WritableColors = Record<number, number>;

// The merged polydata orders its cells by kind (verts, lines, strips, polys), each kind part by part
function cellRanges(parts: readonly HybridPart[]): { ranges: CellRange[][]; cellCount: number } {
  const ranges: CellRange[][] = parts.map(() => []);
  let cellCount = 0;
  for (const kind of CELL_KINDS) {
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

function fillRanges(colors: WritableColors, ranges: readonly CellRange[], color: Rgb): void {
  const channels = color.map((value) => Math.round(value * RGB_MAX));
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
