import type { HybridDbEntry, HybridPart } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import { newHybridEntry } from "@ogw_internal/stores/hybrid_viewer/parts";
import { newInstance as vtkPolyData } from "@kitware/vtk.js/Common/DataModel/PolyData";

const COORDINATES = 3;
const Z_OFFSET = 2;

// A polydata whose points stand on the z axis at the given heights, joined by one line
function polydataAlongZ(heights: readonly number[]): ReturnType<typeof vtkPolyData> {
  const polydata = vtkPolyData();
  polydata.getPoints().setData(Float64Array.from(heights.flatMap((height) => [0, 0, height])), 3);
  polydata.getLines().setData(Uint32Array.from([heights.length, ...heights.keys()]));
  return polydata;
}

function partAlongZ(heights: readonly number[], componentVisible = true): HybridPart {
  return { polydata: polydataAlongZ(heights), componentVisible };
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

export { drawnHeights, requireEntry, entryOf, partAlongZ, polydataAlongZ };
