import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { HybridPart } from "./vtk_types";
import { RGB_MAX } from "@ogw_front/utils/rgb";

// RGBA: a translucent part makes vtk.js draw the actor in its translucent pass
const CHANNELS = 4;
const ALPHA_OFFSET = 3;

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

function fillRanges(colors: WritableColors, ranges: readonly CellRange[], color: ColorRGBA): void {
  const { red, green, blue, alpha } = color;
  const alphaChannel = Math.round(alpha * RGB_MAX);
  for (const [start, end] of ranges) {
    for (let index = start * CHANNELS; index < end * CHANNELS; index += CHANNELS) {
      colors[index] = red;
      colors[index + 1] = green;
      colors[index + 2] = blue;
      colors[index + ALPHA_OFFSET] = alphaChannel;
    }
  }
}

// One 0-255 RGBA quadruple per cell of the merged parts, and the cell ranges of each part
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
