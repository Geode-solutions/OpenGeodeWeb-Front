import type { HybridDbEntry, HybridPart } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import { CHANNELS } from "@ogw_internal/stores/hybrid_viewer/cell_colors";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import { newHybridEntry } from "@ogw_internal/stores/hybrid_viewer/parts";
import { newInstance as vtkPolyData } from "@kitware/vtk.js/Common/DataModel/PolyData";

const COORDINATES = 3;
const Z_OFFSET = 2;
const BLACK: ColorRGBA = { red: 0, green: 0, blue: 0, alpha: 1 };
const RGB_MAX = 255;

// A polydata whose points stand on the z axis at the given heights, joined by one line
function polydataAlongZ(heights: readonly number[]): ReturnType<typeof vtkPolyData> {
  const polydata = vtkPolyData();
  polydata.getPoints().setData(Float64Array.from(heights.flatMap((height) => [0, 0, height])), 3);
  polydata.getLines().setData(Uint32Array.from([heights.length, ...heights.keys()]));
  return polydata;
}

function partAlongZ(
  heights: readonly number[],
  componentVisible = true,
  color: ColorRGBA = BLACK,
): HybridPart {
  return { polydata: polydataAlongZ(heights), componentVisible, color };
}

// A part with a corner (one vertex cell) at height 0, then a line from 0 to 1
function partWithCorner(color: ColorRGBA): HybridPart {
  const polydata = polydataAlongZ([0, 1]);
  polydata.getVerts().setData(Uint32Array.from([1, 0]));
  return { polydata, componentVisible: true, color };
}

// A part made of one triangle strip, or of one polygon, over the same four points
function partWithFaces(kind: "Strips" | "Polys", color: ColorRGBA): HybridPart {
  const polydata = polydataAlongZ([0, 1, 2, 3]);
  polydata.getLines().setData(new Uint32Array());
  polydata[`get${kind}`]().setData(Uint32Array.from([4, 0, 1, 2, 3]));
  return { polydata, componentVisible: true, color };
}

// The 0-255 RGBA color of each cell the entry's actor draws, in cell order
function drawnCellColors(entry: HybridDbEntry): number[][] {
  const colors = [...(entry.polydata.getCellData().getScalars()?.getData() ?? [])];
  return Array.from({ length: colors.length / CHANNELS }, (_cell, index) =>
    colors.slice(index * CHANNELS, (index + 1) * CHANNELS),
  );
}

// An entry whose geometry spans the given bounds: two points at opposite corners, joined by a line
function entryWithBounds(bounds: readonly number[]): HybridDbEntry {
  const [xMin = 0, xMax = 0, yMin = 0, yMax = 0, zMin = 0, zMax = 0] = bounds;
  const polydata = vtkPolyData();
  polydata.getPoints().setData(Float64Array.from([xMin, yMin, zMin, xMax, yMax, zMax]), 3);
  polydata.getLines().setData(Uint32Array.from([2, 0, 1]));
  return newHybridEntry({ part: { polydata, componentVisible: true, color: BLACK } }, true);
}

function entryOf(parts: Record<string, HybridPart>, modelVisible = true): HybridDbEntry {
  return newHybridEntry(parts, modelVisible);
}

// The heights of the points the entry's actor draws, none without an entry
function drawnHeights(entry: HybridDbEntry | undefined): number[] {
  return [...(entry?.polydata.getPoints().getData() ?? [])].filter(
    (_coordinate, index) => index % COORDINATES === Z_OFFSET,
  );
}

// The entry of a data expected in the scene
function requireEntry(entry: HybridDbEntry | undefined): HybridDbEntry {
  if (!entry) {
    throw new Error("The data has no entry in the scene");
  }
  return entry;
}

export {
  RGB_MAX,
  drawnCellColors,
  drawnHeights,
  entryOf,
  entryWithBounds,
  partAlongZ,
  partWithCorner,
  partWithFaces,
  polydataAlongZ,
  requireEntry,
};
